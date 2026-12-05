// DDB per-die effects on DDB's own triggers: sounds and (material) animations from the manifest.
//
// Manifest dice list `sounds` and `animations` as { definition, triggerStart, triggerStop?, loop }.
// Triggers: rollBegin (DSN's SPAWN event), rollComplete, maxRoll and minRoll (RESULT), the removal
// ones (as DSN starts hiding the dice, dsn-wrappers.mjs) and the names of animations started, which
// DDB fires as triggers of their own (index.mjs fireTriggers, siblings.mjs).
//
// Animations are Babylon animation groups ({ from, to, targetedAnimations: [{ animation: {
// property, dataType, framePerSecond, keys: [{ frame, values|value }] }, targetId }] }). Only
// material properties are mapped (emissive glows, alpha fades); node transforms would fight DSN's
// physics. Materials are shared by every die of a type in DSN, so an animated mesh gets its own
// copy first. Frames come from DSN through ticker.mjs.

import { addTick, markBusy, LOOP_SECONDS } from "./ticker.mjs";
import { REMOVAL_TRIGGERS as REMOVAL_LIST } from "./sets.mjs";
import { deepMerge } from "./manifest.mjs";
import { isDieClip, playDieClips, shownMesh } from "./die-clips.mjs";
import { log } from "./log.mjs";

export const EFFECT_TRIGGERS = ["rollComplete", "maxRoll", "minRoll"];

const groups = new Map(); // url -> Promise<group[]>
const loadGroup = (url) => {
  if (!groups.has(url)) {
    groups.set(
      url,
      fetch(url)
        .then((r) => (r.ok ? r.json() : []))
        .then((j) => (Array.isArray(j) ? j : [j]))
        .catch(() => []),
    );
  }
  return groups.get(url);
};

// Babylon material property -> how to apply a keyed value to a three material.
const PROPERTIES = {
  "material.emissiveColor": (m, v) => m.emissive?.setRGB(v[0], v[1], v[2]),
  "material.albedoColor": (m, v) => m.color?.setRGB(v[0], v[1], v[2]),
  "material.emissiveIntensity": (m, v) => (m.emissiveIntensity = v[0]),
  "material.metallic": (m, v) => (m.metalness = v[0]),
  "material.roughness": (m, v) => (m.roughness = v[0]),
  "material.alpha": (m, v) => fade(m, v[0]),
  // DDB's potion liquid level (its LiquidMaterial's u_Cut): Healing and Heroism drain on removal.
  "material.Cut.value": (m, v) => liquidUniform(m, "u_Cut").value = v[0],
  // Rime's crit mist (material.mjs applyMistMaterial): its node blocks, as DDB's tray maps them.
  "material.attachedBlocks.31.value": (m, v) => ownUniform(m, "mist", "u_Removal").value = v[0],
  "material.attachedBlocks.27.value": (m, v) => ownUniform(m, "mist", "u_Alpha").value = v[0],
  "material.attachedBlocks.9.value": (m, v) => ownUniform(m, "mist", "u_Scale").value = v[0],
  visibility: (m, v) => fade(m, v[0]),
  // Texture scrolls (Upside Down's static flicker): on this material's own copy of the texture.
  "material.emissiveTexture.uOffset": (m, v) => offset(m, "emissiveMap", "x", v[0]),
  "material.emissiveTexture.vOffset": (m, v) => offset(m, "emissiveMap", "y", v[0]),
  "material.albedoTexture.uOffset": (m, v) => offset(m, "map", "x", v[0]),
  "material.albedoTexture.vOffset": (m, v) => offset(m, "map", "y", v[0]),
  "material.opacityTexture.uOffset": (m, v) => offset(m, "alphaMap", "x", v[0]),
  "material.opacityTexture.vOffset": (m, v) => offset(m, "alphaMap", "y", v[0]),
};
// Textures come from the set's shared bank: the first offset gives the material its own copy
// (same image), so other dice keep theirs. Babylon's offsets are three's (both shift the UVs).
function offset(m, slot, axis, value) {
  const tex = m[slot];
  if (!tex) return;
  m.userData.ddbOwnTextures ??= new Set();
  if (!m.userData.ddbOwnTextures.has(slot)) {
    m[slot] = tex.clone();
    m.userData.ddbOwnTextures.add(slot);
  }
  m[slot].offset[axis] = value;
}
// A uniform of one of DDB's hand-written materials (ddb.liquid, ddb.mist) for this material copy
// alone (their uniforms are shared by every die).
function ownUniform(m, group, name) {
  const ddb = m.userData.ddb;
  if (!ddb?.[group]?.[name]) return { value: 0 };
  m.userData.ddbOwnUniforms ??= {};
  const key = `${group}.${name}`;
  if (!m.userData.ddbOwnUniforms[key]) {
    const own = { value: ddb[group][name].value };
    m.userData.ddbOwnUniforms[key] = own;
    m.userData = { ...m.userData, ddb: { ...ddb, [group]: { ...ddb[group], [name]: own } } };
    if (m.userData.ddbUniforms) m.userData.ddbUniforms[name] = own;
  }
  return m.userData.ddbOwnUniforms[key];
}
const liquidUniform = (m, name) => ownUniform(m, "liquid", name);

// Opacity, blended only while below 1 (an opaque part faded in must end opaque, not sorted as glass).
function fade(m, a) {
  m.userData.ddbWasTransparent ??= m.transparent;
  m.opacity = a;
  const t = a < 0.999 || m.userData.ddbWasTransparent;
  if (t !== m.transparent) {
    m.transparent = t;
    m.needsUpdate = true;
  }
}
// Babylon `visibility` belongs to the mesh, not its material: that mesh alone gets a copy.
const MESH_ONLY = new Set(["visibility"]);
// Node properties, applied to the mesh. Node transforms are baked into the geometry (and DSN owns
// the die's own transform), so a scale animation only shows or hides the part: Rime's icicles on
// the rolled face shrink away. On other triggers only for dice with sibling models: on maxRoll DDB
// scales whole dice away to swap in the sibling (Themberchaud's dragon, siblings.mjs).
const NODE_PROPERTIES = {
  scaling: (mesh, v) => {
    mesh.visible = Math.min(...v.slice(0, 3)) > 0.05;
  },
};
// As a die is removed (or swapped for a sibling model) its parts may shrink away (Themberchaud):
// the mesh is scaled about the die's centre (its geometry is baked in die space), from the size
// its renderer gave it (userData.ddbBaseScale: Polyhedron sizes the die mesh itself).
const REMOVAL_NODE_PROPERTIES = {
  scaling: (mesh, v) => {
    const base = mesh.userData.ddbBaseScale ?? 1;
    mesh.scale.set(v[0] * base, v[1] * base, v[2] * base);
    mesh.visible = Math.min(...v.slice(0, 3)) > 0.001;
  },
};
const REMOVAL_TRIGGERS = new Set(REMOVAL_LIST);
const unknown = new Set();

/** A Babylon animation key's values (a number, an array, or the values list). */
export function keyValues(k) {
  if (Array.isArray(k.values)) return k.values;
  return Array.isArray(k.value) ? k.value : [k.value ?? 0];
}
function sample(keys, frame) {
  if (frame <= keys[0].frame) return keyValues(keys[0]);
  for (let i = 1; i < keys.length; i++) {
    if (frame <= keys[i].frame) {
      const a = keys[i - 1], b = keys[i], t = (frame - a.frame) / Math.max(1e-6, b.frame - a.frame);
      const va = keyValues(a), vb = keyValues(b);
      return va.map((x, j) => x + (vb[j] - x) * t);
    }
  }
  return keyValues(keys[keys.length - 1]);
}

// "Clone of EE.EE" -> mesh "EE". Babylon prefixes clones and joins node and mesh names.
// "d6_primitive1": Babylon's name for primitive 1 of glTF mesh/node "d6" (three makes a group of
// meshes for a multi-primitive glTF mesh), resolved by index.
function findTarget(dicemesh, targetId) {
  const names = String(targetId ?? "").replace(/^Clone of /, "").split(".").filter(Boolean);
  let found = null;
  // ddbAliases: the glTF node names a merged part stands for (Polyhedron, polyhedron-effects.mjs).
  const named = (o) =>
    names.includes(o.name) ||
    names.includes(o.material?.name) ||
    !!o.userData.ddbAliases?.some((a) => names.includes(a));
  dicemesh.traverse((o) => {
    if (!found && o.isMesh && named(o)) found = o;
  });
  if (found) return shownMesh(found);
  for (const n of names) {
    const m = (/^(.*)_primitive(\d+)$/).exec(n);
    if (!m) continue;
    dicemesh.traverse((o) => {
      if (found || o.name !== m[1]) return;
      const parts = [];
      o.traverse((c) => c.isMesh && parts.push(c));
      found = parts[Number(m[2])] ?? null;
    });
    if (found) return shownMesh(found);
  }
  return null;
}

// Give this die its own copy of a mesh's material, so animating it leaves other dice alone. Every
// mesh of the die sharing that material gets the copy, as in Babylon, where animating
// material.emissiveColor on one number mesh lights all numbers sharing its material (Themberchaud).
export function ownMaterial(mesh, shared = true) {
  if (mesh.userData.ddbOwnMaterial && (shared || mesh.userData.ddbOwnMaterial === "mesh")) return mesh.material;
  const src = mesh.material;
  const copy = cloneMaterial(src);
  if (!shared) {
    mesh.material = copy;
    mesh.userData.ddbOwnMaterial = "mesh";
    return copy;
  }
  let die = mesh;
  while (die.parent && !die.notation) die = die.parent;
  (die.notation ? die : mesh).traverse((o) => {
    if (o.isMesh && o.material === src) {
      o.material = copy;
      o.userData.ddbOwnMaterial = true;
    }
  });
  return copy;
}

/** A copy of a DDB material that keeps its shader hooks and gets textures still loading. */
export function cloneMaterial(src) {
  // Material.copy JSON-copies userData, which holds live objects (uniforms, the copies list of
  // textures still loading, which points back at materials): it is shared by hand below.
  const userData = src.userData;
  src.userData = {};
  let copy;
  try {
    copy = src.clone();
  } finally {
    src.userData = userData;
  }
  copy.onBeforeCompile = src.onBeforeCompile;
  copy.customProgramCacheKey = src.customProgramCacheKey;
  copy.defines = { ...src.defines }; // MeshStandardMaterial.copy resets defines to { STANDARD }
  copy.userData = { ...src.userData }; // same uniform objects (marble time, DSN model scale), own flags
  delete copy.userData.ddbUniforms; // the source's live uniforms: the copy gets its own on compile
  delete copy.userData.ddbOwnUniforms;
  // Textures still loading go onto this copy too (material.mjs applyDdbMaterial).
  if (src.userData.ddbTextures?.pending > 0) src.userData.ddbTextures.copies.push(copy);
  return copy;
}

export const loadAnimationGroup = loadGroup;

// `siblings`: the die has sibling models (siblings.mjs), which DDB swaps in for it on some
// triggers by fading or shrinking the die away.
// Looping animations (pulses, idles, Upside Down's static) repeat as DDB's tray does (three's
// LoopRepeat) until a stop trigger, and then go back to where the loop starts (three restores a
// stopped action's properties). They stop after LOOP_SECONDS anyway.

async function playAnimation(
  dicemesh,
  url,
  retarget = null,
  trigger = "rollComplete",
  override = null,
  siblings = false,
  loop = null,
) {
  const tracks = [];
  // DDB's tray merges its per-set override into the group (manifest.mjs).
  for (const group of (await loadGroup(url)).map((g) => (override ? deepMerge({}, g, override) : g))) {
    // On max/min rolls some sets fade the die out (after flashing it) to swap in a sibling model
    // (Spelljammer's planetoids). Without the sibling (not shipped) such a group is skipped whole.
    const fadesOut = (ta) =>
      ["visibility", "material.alpha"].includes(ta.animation?.property) &&
      (keyValues(ta.animation.keys?.at(-1) ?? {})[0] ?? 1) < 0.05;
    if (
      !siblings &&
      trigger !== "rollComplete" &&
      !REMOVAL_TRIGGERS.has(trigger) &&
      (group.targetedAnimations ?? []).some(fadesOut)
    ) {
      continue;
    }
    (group.targetedAnimations ?? []).forEach((ta, i) => {
      const anim = ta.animation ?? {};
      const node =
        trigger === "rollComplete"
          ? NODE_PROPERTIES[anim.property]
          : REMOVAL_TRIGGERS.has(trigger) || siblings
            ? REMOVAL_NODE_PROPERTIES[anim.property]
            : null;
      const apply = node ?? PROPERTIES[anim.property];
      if (!apply) {
        if (!unknown.has(anim.property)) {
          unknown.add(anim.property);
          log.debug(`animation property not mapped: ${anim.property}`);
        }
        return;
      }
      const mesh = findTarget(dicemesh, retarget?.[i] ?? ta.targetId);
      if (!mesh || !anim.keys?.length) return;
      const from = group.from ?? anim.keys[0].frame,
        to = group.to ?? anim.keys.at(-1).frame;
      tracks.push({
        material: node ? mesh : ownMaterial(mesh, !MESH_ONLY.has(anim.property)),
        apply,
        keys: anim.keys,
        fps: anim.framePerSecond || 30,
        from,
        to,
      });
    });
  }
  if (!tracks.length) return;
  // Effects worth waiting for before DSN fades the canvas (removal, max and min roll ones; not the
  // roll's own pulses and glows).
  if (trigger !== "rollComplete" && trigger !== "rollBegin") {
    markBusy(dicemesh, Math.max(...tracks.map((t) => (t.to - t.from) / t.fps)));
  }
  let time = 0;
  addTick(dicemesh, (delta) => {
    time += delta;
    if (loop) {
      const done = loop.stopped || time > LOOP_SECONDS || !dicemesh.parent;
      for (const t of tracks) {
        const span = t.to - t.from;
        const frame = done || !(span > 0) ? t.from : t.from + ((time * t.fps) % span);
        t.apply(t.material, sample(t.keys, frame));
      }
      if (done) loop.stopped = true;
      return !done;
    }
    let running = false;
    for (const t of tracks) {
      const frame = t.from + time * t.fps;
      t.apply(t.material, sample(t.keys, Math.min(frame, t.to)));
      if (frame < t.to) running = true;
    }
    return running; // hold the last frame
  });
}

export function playSound(url, strength = 1) {
  const sm = game.dice3d?.box?.soundManager;
  if (sm && sm.sounds === false) return;
  // The browser blocks audio until the page has had a click or key press, and Foundry holds every
  // sound until then: a die's sound would play late, with the rest, on the next click.
  if (game.audio?.locked) return;
  const volume = (sm?.volume ?? 0.5) * strength;
  const sound = new foundry.audio.Sound(url, { forceBuffer: true, context: game.audio.interface });
  sound.load().then((s) => s.play({ volume })).catch((err) => log.warn(`sound ${url}`, err));
}

// Every animation started fires its own name as a trigger in turn, as in DDB's tray (LEGO's tiles
// start their scenery, Spelljammer's ships their sounds), this many levels deep at most.
export const MAX_TRIGGER_CHAIN = 4;

/** The names of the animations started that fire next: each once, and none of those just fired. */
export const chainedTriggers = (started, fired) => [...new Set(started)].filter((n) => n && !fired.includes(n));

/** Triggers a settled die fires: rollComplete always, maxRoll/minRoll on the faces' extremes. */
export function triggersFor(type, value) {
  const faces = type === "d100" ? 10 : parseInt(String(type).slice(1));
  const out = ["rollComplete"];
  if (value === faces) out.push("maxRoll");
  if (value === 1 && type !== "d100") out.push("minRoll");
  return out;
}

/**
 * Triggers a die fires when DSN removes it (hides the roll or clears the board): dieRemoved, plus
 * the crit / fail / other variants some sets use (Themberchaud, Bigby's).
 */
export function removalTriggersFor(type, value) {
  const faces = type === "d100" ? 10 : parseInt(String(type).slice(1));
  const out = ["dieRemoved"];
  if (value === faces) out.push("critDieRemoved");
  else if (value === 1 && type !== "d100") out.push("failDieRemoved");
  else out.push("nonCritNonFailDieRemoved");
  return out;
}

/** Plays only the die's manifest sounds for the given triggers (roll start, removal). */
export function playTriggerSounds(info, triggers) {
  for (const s of info.sounds ?? []) if (triggers.includes(s.trigger) && s.url) playSound(s.url);
}

/**
 * A die result as DDB's manifests count it (animation `value`s). DSN gives a d100 its tens digit,
 * 1..10 (10 for 00); DDB counts 10..90 and 0. Other dice agree (d10: 1..10).
 */
export const ddbValue = (type, value) => (type === "d100" && value !== undefined ? (value % 10) * 10 : value);

/**
 * A node's animation list with each set of alternatives ({ choices }) resolved to one of them, at
 * random, as DDB's tray does every time it handles a trigger.
 */
export function expandAnimations(list) {
  const out = [];
  for (const a of list ?? []) {
    if (a.choices) out.push(...(a.choices[Math.floor(Math.random() * a.choices.length)] ?? []));
    else out.push(a);
  }
  return out;
}

/**
 * Plays only the die's manifest animations for the given triggers (removal: sounds go apart).
 * Animations with a `value` (Rime's per-value icicles) only play when the die shows that value.
 * Returns the names of the animations started: DDB fires each as a trigger of its own.
 */
export function playTriggerAnimations(dicemesh, info, triggers, value) {
  const started = [];
  const siblings = !!info.siblings?.length;
  const v = ddbValue(info.die, value);
  // Running loops whose stop trigger this is (DDB stops before it starts).
  const loops = (dicemesh.userData.ddbLoops ??= new Map());
  for (const [name, loop] of loops) {
    if (loop.stop.some((t) => triggers.includes(t))) loop.stopped = true;
    if (loop.stopped) loops.delete(name);
  }
  const clips = [];
  for (const a of expandAnimations(info.animations)) {
    if (!triggers.includes(a.trigger) || (a.value !== undefined && a.value !== v)) continue;
    started.push(a.name);
    // A glTF clip of the die (die-clips.mjs); result poses (no rig) are swapped in apart.
    if (isDieClip(info, a.name)) {
      clips.push(a);
      continue;
    }
    if (!a.url) continue;
    let loop = null;
    if (a.loop) {
      if (loops.has(a.name)) continue; // already repeating
      loop = { stop: a.stop ?? [], stopped: false };
      loops.set(a.name, loop);
    }
    playAnimation(dicemesh, a.url, a.retarget, a.trigger, a.override, siblings, loop).catch((err) => log.warn(`animation ${a.url}`, err));
  }
  playDieClips(dicemesh, info, triggers, clips);
  return started;
}

/** Plays the die's manifest sounds and animations for the given triggers. info = dieInfo(). */
export function playEffects(dicemesh, info, triggers, value) {
  playTriggerSounds(info, triggers);
  return playTriggerAnimations(dicemesh, info, triggers, value);
}
