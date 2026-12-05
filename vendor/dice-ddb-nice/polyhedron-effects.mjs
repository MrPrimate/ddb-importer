// D&D Beyond dice effects on Polyhedron's dice (polyhedron-3d-dice 0.4.3+), through its per-die
// hooks: polyhedron.dieStart (DDB's rollBegin), polyhedron.dieStop (rollComplete, maxRoll,
// minRoll, and the result face's numbers glowing) and polyhedron.dieRemove (the removal sounds).
// The trigger handling is Dice So Nice's (effects.mjs, particles.mjs): the manifest's
// sounds, its material animations (glows, fades, colour and texture shifts) with the animations
// they start, and its particle systems. polyhedron.prepareDice gets the particle programs, so
// they compile before the throw rather than in it.
//
// Polyhedron's constraints, and how they are met:
// - The hooks run on every client that animates the throw, each with its own timing; a blind or
//   whispered roll shows ghost dice with no value. So nothing is synced, and a die with no value
//   gets no result effects.
// - Polyhedron draws only when something changes, and runs no per-die mixer: the effects get
//   frames from Polyhedron's own loop (Polyhedron.onFrame; ticker.mjs addTick, through
//   userData.ddbFrames), which draws each frame they run. The pulsing result glow keeps the loop
//   going while its die is on the table.
// - Meshes are pooled and reused by later rolls: every die's material already is its own (so
//   animations do not clone it), and everything changed is put back on dieRemove.
// - Polyhedron merges a model into one part per material, so the glTF nodes DDB's animations
//   target are gone: each part carries the names of the nodes drawn with its material
//   (userData.ddbAliases, matched by effects.mjs).
// - Sibling models (siblings.mjs: Themberchaud's dragon, Icy Throne's snow) are built with
//   Polyhedron's three, loader and lights, and sit next to the die in its group rather than in it,
//   since DDB shrinks the die away to swap one in. Polyhedron bakes each die's model into its
//   geometry as turn(value) * scale * (model - fit centre), and gives that per value
//   (Polyhedron.importedFrame); the value shown comes with dieStart, so a ghost die gets none.
//   A sibling takes the turn and the model's origin, at one size: a d10's stretch to
//   Polyhedron's shape is not applied to a model beside it.
//   They follow the die from the scene's onBeforeRender, which runs after Polyhedron moves the
//   dice and before it draws them, and their programs (skinned ones too) are registered with
//   polyhedron.prepareDice.
//
// - Particles are built with Polyhedron's three (Polyhedron.THREE) in its scene, at the scale
//   between its die and DDB's units (the material patch's, polyhedron-shader.mjs modelScale),
//   and go with their die on dieRemove (local ones are its children, and the mesh is reused).
//
// - A d20 with its own crit or fumble effects is exported with critFx "custom" for that kind
//   (polyhedron-format.mjs critFxFor): Polyhedron skips its show of that kind for it, and DDB's
//   play on dieStop; the other kind keeps Polyhedron's show.
//
// - Polyhedron fades a roll's dice out once they have rested for its "Time on Table" (2 s by
//   default), which cut Themberchaud's 7 s dragon short. Its crit event offers a hold, but only
//   for the crits it shows itself (its settings decide), so our dice hold the play themselves
//   (play.holdFade, found through DiceBox's plays: debug internals) while their animations run
//   (holdPlay), at most HOLD_LIMIT seconds. When the fade would start (fadeStart), each
//   die plays DDB's removal (Everlasting Rime's snow storm, Themberchaud's melt, removal
//   sounds) and holds the fade for it, as Dice So Nice's "Show removal effects before the tray
//   hides" does. DDB's dissolve is not drawn: Polyhedron's own fade follows. Polyhedron keeps its
//   die's root mesh opaque until that fade, so a removal fading that mesh's alpha (Elder Heart,
//   Upside Down, if theirs is the root) does not show.
//
// - The die's own glTF clips (Clockwork's pulse) play on an animated copy of the model inside the
//   die (die-clips.mjs), placed by Polyhedron's frame for the value shown (stretch included), drawn
//   with the die's own
//   materials (matched by name) while the die's meshes are taken out of the camera's layers.
//
// Not carried over: per-value result poses (Dice of Vecna), sibling particle systems, and
// DDB's dissolve.

import { LIB_ID, polyhedronApi } from "./config.mjs";
import { DIE_TYPES } from "./sets.mjs";
import {
  playTriggerSounds, playTriggerAnimations, triggersFor, removalTriggersFor, chainedTriggers, MAX_TRIGGER_CHAIN,
} from "./effects.mjs";
import { materialMode, patchShader } from "./material.mjs";
import { playParticles, particleProbes } from "./particles.mjs";
import { keepDieClips, dropDieClips, dieClipTimeLeft } from "./die-clips.mjs";
import {
  attachSiblings,
  fireSiblingTriggers,
  settleSiblings,
  detachSiblings,
  followSiblings,
  prepareSiblings,
  siblingTimeLeft,
  OWN,
} from "./siblings.mjs";
import { busyFor } from "./ticker.mjs";
import {
  preparedDie,
  preparedAliases,
  preparedBank,
  preparedLoader,
  preparedRig,
  modelScale,
  clock,
  now,
} from "./polyhedron-shader.mjs";
import { log } from "./log.mjs";

// Polyhedron's three classes for particles (the class every system and probe is built with).
const threeClasses = () => {
  const T = polyhedronApi()?.THREE;
  return (
    T && {
      Mesh: T.Mesh,
      BufferGeometry: T.BufferGeometry,
      BufferAttribute: T.BufferAttribute,
      Material: T.MeshStandardMaterial,
    }
  );
};

/** Our die info for a hook's info ({ setId, type, shapeId }), as a DDB die type. */
export function dieType(info) {
  return info?.shapeId === "d10t" ? "d100" : info?.type;
}

/**
 * A Polyhedron result as Dice So Nice gives it (effects.mjs counts in those): the tens die's
 * 0..90 become its digit 1..10 (10 for 00). Other dice agree.
 */
export function dsnValue(type, value) {
  if (value === null || value === undefined || value === "") return null;
  const v = Number(value);
  if (!Number.isFinite(v)) return null;
  return type === "d100" ? (v === 0 ? 10 : v / 10) : v;
}

/**
 * The result face's direction in the die's own space (the patch's numberTop): Polyhedron turns
 * each value's geometry so that value reads along its shape's read direction (a d4: its top
 * corner). shape: Polyhedron's shape for the die.
 */
export function resultTop(shape, value) {
  const read = shape?.reads?.find((r) => String(r.value) === String(value));
  return read?.dir ? [...read.dir] : null;
}

// Frames for every running effect, run in Polyhedron's own loop (Polyhedron.onFrame), which draws
// each frame a callback is registered. Polyhedron drops its callbacks whenever its loop goes idle
// without telling us, so a callback that has not run lately is registered again.
const ticks = new Set();
let unsubscribe = null;
let lastStep = -Infinity;
const STALE_MS = 250;
const box = () => polyhedronApi()?._debug?.DiceBox?.instance ?? null;
function step(dtMs) {
  lastStep = performance.now();
  clock.value = now();
  const dt = Math.min(dtMs / 1000, 0.1);
  for (const t of [...ticks]) if (t.fn(dt) === false) ticks.delete(t);
  if (ticks.size) return;
  unsubscribe?.();
  unsubscribe = null;
}
function ensureFrames() {
  if (unsubscribe && performance.now() - lastStep < STALE_MS) return;
  unsubscribe?.();
  lastStep = performance.now(); // registered now: not stale before its first frame
  unsubscribe = polyhedronApi()?.onFrame?.(step) ?? null;
}
const FRAMES = {
  add(mesh, fn) {
    ticks.add({ mesh, fn });
    ensureFrames();
  },
};
const stopTicks = (mesh) => {
  for (const t of ticks) if (t.mesh === mesh) ticks.delete(t);
};

// --- holding Polyhedron's fade (see the header) ----------------------------------------------

// Seconds a die's animations may hold the roll after it stops, and its removal after that (as
// Dice So Nice's hold and removal do). Each is one of Polyhedron's holds, which it caps at 20 s.
const HOLD_LIMIT = 20;
const REMOVAL_LIMIT = 6;
// DDB's die removal timing (frames 40 to 80 at 30 fps): how long a removal with effects is shown.
const REMOVAL_SECONDS = 80 / 30;

// The Polyhedron play a die is in (its DiceBox's plays), or null.
function playOf(mesh) {
  for (const play of box()?.plays ?? []) if (play.dice?.some((d) => d.mesh === mesh)) return play;
  return null;
}

/**
 * When Polyhedron starts fading a play's dice (performance.now() ms, as its DiceBoxPlay works it
 * out): once its last die has rested for the play's hold time, or once a held play is released.
 * Null while that is not known (a streamed throw, an unreleased hold).
 */
export function fadeStart(play) {
  if (play?.hold) return play.hold.releasedAt ?? null;
  if (!Number.isFinite(play?.start) || !Number.isFinite(play.duration) || !(play.speed > 0)) return null;
  return play.start + (play.duration * 1000) / play.speed + (play.holdMs ?? 0);
}

// Seconds left of a die's DDB effects: its own (markBusy), its glTF clips' and its sibling models'.
// The clips' and siblings' are read from their animations, which run slower than the clock when
// frames are slow (each frame's step is capped).
const effectsLeft = (mesh) => Math.max(busyFor(mesh), dieClipTimeLeft(mesh), siblingTimeLeft(mesh));

// Every animation of a list, alternatives included (manifest.mjs animationList).
const allAnimations = (list) => (list ?? []).flatMap((a) => (a.choices ? a.choices.flat() : [a]));

/** Whether a die has anything to show on these removal triggers (animations, particles, siblings'). */
export function showsRemoval(die, triggers) {
  return [
    ...allAnimations(die?.animations),
    ...(die?.particles ?? []),
    ...(die?.siblings ?? []).flatMap((s) => [...allAnimations(s.animations), ...(s.particles ?? [])]),
  ].some((x) => triggers.includes(x.trigger));
}

/**
 * Holds the play's fade while the die's effects run, then, when the fade would start, plays the
 * die's removal and holds the fade for that (see the header).
 */
function holdPlay(mesh, die, type, value) {
  const play = playOf(mesh);
  if (typeof play?.holdFade !== "function") return;
  // play.holdFade(promise) keeps the fade back until the promise settles (or its 20 s cap).
  // Polyhedron fades from the latest hold's end, never before its own fade start, and clears the
  // holds when the roll is skipped.
  let release = null;
  const hold = () => {
    if (release) return;
    play.holdFade(new Promise((resolve) => (release = resolve)));
  };
  const letGo = () => {
    release?.();
    release = null;
  };
  mesh.userData.ddbRelease = letGo;
  const stopped = performance.now();
  let removing = null; // { at, seconds } once the removal has started
  const tick = () => {
    const now = performance.now();
    if (!play.dice.some((d) => d.mesh === mesh)) {
      letGo();
      return false;
    }
    if (!removing) {
      const left = Math.min(effectsLeft(mesh), HOLD_LIMIT - (now - stopped) / 1000);
      const start = fadeStart(play);
      if (start === null || now < start || left > 0) {
        // Held up to the fade (or past it while the animations run), so no fade frame comes
        // before the removal. An unknown fade time is Polyhedron's to wait for.
        if (start === null && left <= 0) letGo();
        else hold();
        return true;
      }
      const triggers = removalTriggersFor(type, value);
      removing = { at: now, seconds: showsRemoval(die, triggers) ? REMOVAL_SECONDS : 0 };
      mesh.userData.ddbRemoved = true;
      // The removal gets a hold of its own (and its own cap); both change before Polyhedron's
      // next frame, so the fade cannot start between them.
      letGo();
      hold();
      fire(mesh, die, triggers, value);
    }
    const t = (now - removing.at) / 1000;
    const left = Math.min(Math.max(effectsLeft(mesh), removing.seconds) - t, REMOVAL_LIMIT - t);
    if (left > 0) return true;
    letGo();
    return false;
  };
  // Held from this frame on, so a hold time of 0 cannot start the fade before the first tick.
  if (tick()) FRAMES.add(mesh, tick);
}

// What the effects may change on a die's meshes and materials, put back on dieRemove.
const MATERIAL_FIELDS = [
  "emissiveIntensity",
  "metalness",
  "roughness",
  "opacity",
  "transparent",
  "map",
  "emissiveMap",
  "alphaMap",
];
const MATERIAL_COLOURS = ["color", "emissive"];
const USER_DATA = [
  "ddbAliases",
  "ddbBaseScale",
  "ddbFrames",
  "ddbFx",
  "ddbParticles",
  "ddbResult",
  "ddbLoops",
  "ddbOwnMaterial",
  "ddbBusyUntil",
  "ddbClips",
  "ddbTicker",
  "ddbOwnTextures",
  "ddbWasTransparent",
  "ddbRemoved",
  "ddbRelease",
  "ddbModel",
  OWN,
];
const saved = new WeakMap();

function snapshot(mesh, aliases) {
  const parts = [];
  mesh.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    parts.push({
      object: o,
      visible: o.visible,
      scale: o.scale.clone(),
      material: m,
      fields: Object.fromEntries(MATERIAL_FIELDS.filter((k) => k in m).map((k) => [k, m[k]])),
      colours: Object.fromEntries(MATERIAL_COLOURS.filter((k) => m[k]?.clone).map((k) => [k, m[k].clone()])),
    });
    // Each die's material is already its own: animations change it in place (effects.mjs).
    o.userData.ddbOwnMaterial = "mesh";
    o.userData.ddbAliases = aliases(m.name);
    // The size Polyhedron gave the part, which DDB's shrink animations scale from.
    o.userData.ddbBaseScale = o.scale.x;
  });
  saved.set(mesh, parts);
}

function restore(mesh) {
  for (const p of saved.get(mesh) ?? []) {
    const m = p.object.material === p.material ? p.material : null;
    p.object.visible = p.visible;
    p.object.scale.copy(p.scale);
    if (m) {
      let rebuild = false;
      for (const [k, v] of Object.entries(p.fields)) {
        if (m[k] === v) continue;
        if (k === "transparent") rebuild = true;
        // A scrolled texture is this material's own copy (effects.mjs offset): dropped.
        if (m[k]?.isTexture && m.userData.ddbOwnTextures?.size) m[k].dispose();
        m[k] = v;
      }
      for (const [k, v] of Object.entries(p.colours)) m[k].copy(v);
      if (rebuild) m.needsUpdate = true;
      for (const k of USER_DATA) delete m.userData[k];
    }
    for (const k of USER_DATA) delete p.object.userData[k];
  }
  saved.delete(mesh);
}

/**
 * Fires DDB triggers on a Polyhedron die: sounds, animations (and the ones they start) and
 * particles. fx: the die's { bank, unit, three } (dieStart), without which particles are skipped.
 */
function fire(mesh, info, triggers, value, { sounds = true, depth = 0 } = {}) {
  if (sounds) playTriggerSounds(info, triggers);
  const started = playTriggerAnimations(mesh, info, triggers, value);
  const fx = mesh.userData.ddbFx;
  if (fx?.bank && fx.unit && fx.three && info.particles?.length) {
    playParticles(mesh, info, fx.bank, triggers, value, { unit: fx.unit, time: clock, three: fx.three })
      .catch((err) => log.warn("Polyhedron particles failed", err));
  }
  started.push(...fireSiblingTriggers(mesh, triggers, value));
  chain(mesh, info, started, triggers, value, depth);
}
// Animations started fire their own names as triggers (on the die and its siblings).
function chain(mesh, info, started, triggers, value, depth) {
  const next = chainedTriggers(started, triggers);
  if (next.length && depth < MAX_TRIGGER_CHAIN) fire(mesh, info, next, value, { sounds: true, depth: depth + 1 });
}

// --- sibling models (see the header) ---------------------------------------------------------

const PROGRAM_VERSION = 1; // bumped when the sibling materials' patch changes (program cache)
// The camera layer Polyhedron's bloom pass draws (its DiceBloom BLOOM_LAYER, not exported).
const POLYHEDRON_BLOOM_LAYER = 7;
const siblingCompile = function (shader) {
  patchShader(shader, this);
};

/**
 * siblings.mjs's context for a set's die on Polyhedron, without the die-only parts (frame,
 * chain), or null while the set is not prepared.
 */
function siblingBase(setId, type, die) {
  const T = polyhedronApi()?.THREE;
  const loader = preparedLoader(setId);
  if (!T || !loader || !die?.siblings?.length) return null;
  return {
    info: die, bank: preparedBank(setId), id: `polyhedron:${setId}`, setId, type,
    three: async () => T, loader, Physical: T.MeshPhysicalMaterial, shaderHook: siblingCompile,
    // Not on Polyhedron's bloom layer: its bloom pass draws whatever is there fully lit and adds
    // it over the glowing die's screen rectangle (Themberchaud's dragon as a bright square).
    layers(mesh) {
      mesh.layers.enableAll();
      mesh.layers.disable(POLYHEDRON_BLOOM_LAYER);
    },
    // Polyhedron's lights, environment and program cache, as for the dice (polyhedron-shader.mjs).
    finish(material, info, spec) {
      const ddb = material.userData.ddb;
      if (ddb) ddb.time = clock;
      if (material.defines) delete material.defines.DDB_LIGHTS;
      material.envMap = null;
      if (info?.props?.environmentIntensity !== undefined) material.envMapIntensity = info.props.environmentIntensity;
      const key = `ddb-sibling${PROGRAM_VERSION}-${setId}-${spec.name}-${material.name}`;
      material.customProgramCacheKey = () => key;
    },
  };
}

// --- where a die's model sits in the die (Polyhedron.importedFrame) ---------------------------

// Polyhedron record id + die type -> its importedFrame once loaded (null when it has none), or
// the Promise while it loads.
const frames = new Map();
const frameKey = (recordId, type) => `${recordId}|${type}`;

/** Starts loading a die type's frame; returns it once loaded, else null. */
function modelFrameOf(recordId, type) {
  const key = frameKey(recordId, type);
  if (!frames.has(key)) {
    const loading = Promise.resolve(polyhedronApi()?.importedFrame?.(recordId, type))
      .catch(() => null)
      .then((frame) => {
        if (frames.get(key) === loading) frames.set(key, frame ?? null);
        return frame ?? null;
      });
    frames.set(key, loading);
  }
  const frame = frames.get(key);
  return frame instanceof Promise ? null : frame;
}

/** Forgets the frames of a re-imported set (its models, so their fit, may have changed). */
export function forgetModelFrames(recordId) {
  for (const key of [...frames.keys()]) if (key.startsWith(`${recordId}|`)) frames.delete(key);
}

/**
 * Polyhedron's matrix of a die's model in the die for the value it shows (16 numbers, column
 * major: model space to the die's own space, before the size Polyhedron gives the die), or null
 * for a ghost die or a frame not loaded yet.
 */
function valueFrame(mesh) {
  const at = mesh.userData.ddbModel;
  return at ? modelFrameOf(at.recordId, at.type)?.values?.[at.value] ?? null : null;
}

/**
 * Where a model beside the die sits (siblings.mjs frame), from Polyhedron's frame for the value
 * shown ({ quaternion, matrix }): the model's origin as the die's model has it (the matrix's
 * translation), its turn, and one size, the cube root of the matrix's volume. A d10's stretch to
 * Polyhedron's shape is not applied to it. size: the size Polyhedron gave the die. Writes into
 * out ({ offset: Vector3, turn: Quaternion, unit }) and returns it.
 */
export function siblingPlace(value, size, out) {
  const m = value.matrix;
  const det = m[0] * (m[5] * m[10] - m[9] * m[6]) - m[4] * (m[1] * m[10] - m[9] * m[2])
    + m[8] * (m[1] * m[6] - m[5] * m[2]);
  out.offset.set(m[12], m[13], m[14]).multiplyScalar(size);
  out.turn.fromArray(value.quaternion);
  out.unit = Math.cbrt(det) * size;
  return out;
}

/** siblingPlace for a die as it is now (siblings.mjs frame), or null while it is not known. */
function siblingFrame(T) {
  const out = { offset: new T.Vector3(), turn: new T.Quaternion(), unit: 1 };
  return (mesh) => {
    const value = valueFrame(mesh);
    return value ? siblingPlace(value, mesh.userData.ddbBaseScale ?? mesh.scale.x, out) : null;
  };
}

// --- the die's own glTF clips (die-clips.mjs) ----------------------------------------------

/**
 * Sets matrix to where the die's model sits in it (an animated copy of the model rides there),
 * stretch included; false while that is not known.
 */
function clipFrame(mesh, matrix) {
  const value = valueFrame(mesh);
  if (!value) return false;
  matrix.fromArray(value.matrix);
  return true;
}

/**
 * The die's mesh drawing each part of its animated copy: Polyhedron draws a model as one mesh per
 * material (the die, then its userData.part children), so by material name.
 */
function partsByMaterial(dicemesh) {
  const byName = new Map();
  dicemesh.traverse((o) => {
    if (o.isMesh && (o === dicemesh || o.userData.part !== undefined) && !byName.has(o.material?.name)) {
      byName.set(o.material?.name, o);
    }
  });
  return (o) => byName.get(o.material?.name) ?? null;
}

// Die infos whose clips are kept (die-clips.mjs keeps them per die info).
const clipsKept = new WeakSet();
function keepClips(setId, type, die) {
  const rig = preparedRig(setId, type);
  const T = polyhedronApi()?.THREE;
  if (!rig || !T || clipsKept.has(die)) return;
  clipsKept.add(die);
  keepDieClips(die, rig.scene, clipFrame, rig.clips, { three: async () => T, match: partsByMaterial });
}

// Dice with sibling models on the table, followed as each scene draws.
const following = new Set();
function followIn(scene) {
  if (!scene || scene.userData.ddbFollow) return;
  scene.userData.ddbFollow = true;
  const before = scene.onBeforeRender;
  scene.onBeforeRender = function (...args) {
    before?.apply(this, args);
    for (const mesh of following) followSiblings(mesh);
  };
}

function removeSiblings(mesh) {
  following.delete(mesh);
  const state = mesh.userData[OWN];
  detachSiblings(mesh, OWN);
  // Each die's copies of the sibling materials (siblings.mjs): the shared textures stay.
  for (const s of state?.list ?? []) {
    s.mixer?.stopAllAction();
    s.object.traverse((o) => {
      if (o.isMesh) o.material?.dispose?.();
    });
  }
}

/** A die's particle needs: its set's texture bank, its DDB unit and Polyhedron's three. */
function particleContext(info, setId, type) {
  const record = polyhedronApi()?.importedDice?.().find((r) => r.id === info.setId);
  const shape = polyhedronApi()?.getShape?.(info.shapeId);
  return { bank: preparedBank(setId), unit: modelScale(shape, record?.dice?.[type]?.fit), three: threeClasses() };
}

// Set id -> Promise of what its dice show during a roll (particle probe materials, sibling model
// meshes), for polyhedron.prepareDice.
const probes = new Map();
function probesFor(setId) {
  if (!probes.has(setId)) {
    const three = threeClasses();
    const dice = DIE_TYPES.map((type) => [type, preparedDie(setId, type)]).filter(([, die]) => die);
    if (!three || !dice.length) return null; // not ready yet: asked again next time
    const quiet = (what) => (err) => {
      log.debug(`${what} programs of ${setId} not prepared`, err);
      return [];
    };
    const siblings = (type, die) => {
      const ctx = siblingBase(setId, type, die);
      if (!ctx) return [];
      // Skinned meshes (Themberchaud's dragon) included: Polyhedron binds its copy of one to the
      // original's skeleton.
      return prepareSiblings(ctx).then((objects) => {
        const meshes = [];
        for (const object of objects) {
          object.traverse((o) => {
            if (o.isMesh) meshes.push(o);
          });
        }
        return meshes;
      }).catch(quiet("sibling model"));
    };
    probes.set(
      setId,
      Promise.all(
        dice.flatMap(([type, die]) => [particleProbes(die, three).catch(quiet("particle")), siblings(type, die)]),
      ).then((lists) => lists.flat()),
    );
  }
  return probes.get(setId);
}

/** Hooks Polyhedron's per-die events for our dice (call at init). */
export function startPolyhedronEffects() {
  const prefix = `${LIB_ID}-`;
  const ours = (info) => !!info?.imported && String(info.setId).startsWith(prefix);
  const dieOf = (info) => preparedDie(info.setId.slice(prefix.length), dieType(info));
  const guard = (name, fn) => (mesh, info) => {
    if (!ours(info)) return;
    try {
      fn(mesh, info);
    } catch (err) {
      log.warn(`Polyhedron ${name} effects failed`, err);
    }
  };

  // Particle programs compile with the dice (the hook may run several times for the same dice;
  // Polyhedron dedupes what is registered). A set's probes are built on its first call, and its
  // dice's model frames start loading.
  const resolved = new Map();
  Hooks.on("polyhedron.prepareDice", (dice, { setIds, register }) => {
    for (const d of dice ?? []) if (String(d.setId).startsWith(prefix)) modelFrameOf(d.setId, dieType(d));
    for (const id of setIds ?? []) {
      if (!String(id).startsWith(prefix)) continue;
      const setId = id.slice(prefix.length);
      if (resolved.has(setId)) {
        for (const m of resolved.get(setId)) register(m);
        continue;
      }
      probesFor(setId)?.then((list) => resolved.set(setId, list));
    }
  });

  Hooks.on("polyhedron.dieStart", guard("start", (mesh, info) => {
    const die = dieOf(info);
    if (!die) return;
    // A reused mesh whose removal was missed.
    if (saved.has(mesh)) {
      stopTicks(mesh);
      mesh.userData.ddbRelease?.();
      removeSiblings(mesh);
      dropDieClips(mesh);
      restore(mesh);
    }
    const setId = info.setId.slice(prefix.length);
    snapshot(mesh, (material) => preparedAliases(setId, dieType(info), material));
    // The value Polyhedron's geometry shows, for its model frame; a ghost die has none.
    if (info.value !== null && info.value !== undefined) {
      mesh.userData.ddbModel = { recordId: info.setId, type: dieType(info), value: String(info.value) };
      modelFrameOf(info.setId, dieType(info));
    }
    mesh.userData.ddbFrames = FRAMES;
    mesh.userData.ddbFx = particleContext(info, setId, dieType(info));
    keepClips(setId, dieType(info), die);
    startSiblings(mesh, info, setId, die);
    fire(mesh, die, ["rollBegin"], null);
  }));

  Hooks.on("polyhedron.dieStop", guard("stop", (mesh, info) => {
    const die = dieOf(info);
    const type = dieType(info);
    const value = dsnValue(type, info.value);
    if (!die || value === null) return;
    const shape = polyhedronApi()?.getShape?.(info.shapeId);
    const top = resultTop(shape, info.value);
    if (top) {
      mesh.userData.ddbResult = { top, time: now() };
      // The glow pulses (numbersMode 1) while the die is on the table, or fades in over ~3 s (2).
      if (materialMode(die).numbers === "texture") {
        const pulse = (die.props?.numbersMode ?? 1) < 1.5;
        let left = 3;
        FRAMES.add(mesh, (dt) => !!mesh.userData.ddbResult && (pulse || (left -= dt) > 0));
      }
    }
    fire(mesh, die, triggersFor(type, value), value);
    settleSiblings(mesh);
    holdPlay(mesh, die, type, value);
  }));

  Hooks.on("polyhedron.dieRemove", guard("remove", (mesh, info) => {
    const die = dieOf(info);
    stopTicks(mesh);
    mesh.userData.ddbRelease?.();
    for (const loop of mesh.userData.ddbLoops?.values?.() ?? []) loop.stopped = true;
    // The die leaves now: its particles go with it (particles.mjs Emitter.dispose).
    for (const em of mesh.userData.ddbParticles ?? []) {
      em.stop();
      em.dispose();
    }
    // A die removed before its removal played (a new roll, a skipped hold): its sounds only.
    const value = dsnValue(dieType(info), info.value);
    if (die && value !== null && !mesh.userData.ddbRemoved) {
      playTriggerSounds(die, removalTriggersFor(dieType(info), value));
    }
    removeSiblings(mesh);
    dropDieClips(mesh);
    restore(mesh);
  }));

  // The die's sibling models, placed by its model's frame in Polyhedron's die (see the header).
  // Not on a ghost die, whose value (so frame) is unknown.
  function startSiblings(mesh, info, setId, die) {
    const ctx = siblingBase(setId, dieType(info), die);
    const T = polyhedronApi()?.THREE;
    if (!ctx || !T || !mesh.userData.ddbModel) return;
    attachSiblings(mesh, {
      ...ctx, frame: siblingFrame(T),
      // Animations started by triggers that waited for the models.
      chain: (started, triggers, value) => chain(mesh, die, started, triggers, value, 0),
    });
    following.add(mesh);
    followIn(info.scene);
  }
}
