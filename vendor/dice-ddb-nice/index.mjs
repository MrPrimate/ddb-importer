// The library's entry: registers D&D Beyond dice sets as Dice So Nice systems. A host module
// (ddb-importer, the standalone dice-ddb-nice module, or the dice-ddb-nice prototype) calls
// startDdbDice in its init hook; nothing runs on import. See README.md.

import { HOST, STYLESHEETS, configure, getSetting, environmentUrls, asset } from "./config.mjs";
import { DSN, loadDsnApi } from "./dsn-api.mjs";
import { DIE_TYPES, REMOVAL_TRIGGERS, systemId, listRegistrySets, fetchColliders } from "./sets.mjs";
import { loadManifest } from "./manifest.mjs";
import { TextureBank } from "./three.mjs";
import {
  applyDdbMaterial,
  patchShader,
  setDieResult,
  resultTop,
  scaleAttenuation,
  syncLights,
  startLiquidWobble,
  startDissolve,
  loadPhysicalClass,
  physicalFor,
  loadEnvironment,
  TUNING,
  EMISSIVE_BOOST,
  BLOOM_LEVEL,
} from "./material.mjs";
import { registerShapes, shapeName, colliderKey, DDB_TO_DSN_SCALE } from "./layouts.mjs";
import { makeResultChecker, verifyFaces, stats, expectedValue } from "./verify.mjs";
import {
  playTriggerSounds, playTriggerAnimations, triggersFor, removalTriggersFor, ownMaterial, expandAnimations, ddbValue,
  chainedTriggers, MAX_TRIGGER_CHAIN,
} from "./effects.mjs";
import {
  attachSiblings,
  fireSiblingTriggers,
  settleSiblings,
  preloadSiblings,
  siblingTimeLeft,
  detachSiblings,
  SFX,
} from "./siblings.mjs";
import { installSfx, installHoldSfx, queueHold } from "./sfx.mjs";
import { prepareModel, applyResultPose } from "./model-prep.mjs";
import { dieClipNames, keepDieClips, hasResultClips, dieClipTimeLeft } from "./die-clips.mjs";
import { installWrappers, featureEnabled, removeDdbDie } from "./dsn-wrappers.mjs";
import { addTick, markBusy, busyFor } from "./ticker.mjs";
import { playParticles, stopParticles, sweepParticles } from "./particles.mjs";
import { showResultLabel, removeResultLabel } from "./result-label.mjs";
import { registerSettings, getEnabledSets } from "./settings.mjs";
import { DdbDicePicker } from "./picker/picker.mjs";
import { DiceSettingsConfig } from "./dsn-features.mjs";
import { deriveSet, hintsFor } from "./derive/from-model.mjs";
import { startPolyhedron } from "./polyhedron.mjs";
import { warmDice } from "./warmup.mjs";
import { log } from "./log.mjs";

/**
 * The part of the api a host relies on from start; the rest is added at registration.
 * @typedef {object} DdbDiceApi
 * @property {string} host the module running the library
 * @property {boolean} dsnActive
 * @property {(options?: { source?: object }) => Promise<unknown>} openPicker
 * @property {() => Promise<unknown>} openSettings the display settings and Dice So Nice switches
 */

/**
 * What the library offers once sets are registered: the registry (system id -> set entry), the
 * collider shapes, the picker, test helpers (stats, verifyFaces, deriveColliders) and the tuning
 * knobs. Filled in at registration; the host decides where to expose it.
 * @type {DdbDiceApi & Record<string, any>}
 */
export const api = {};

// More than one module can carry this library (ddb-importer bundles it, the prototype and the
// standalone module load it as files), each its own copy. Only one may run: two would register
// every set twice. The first to start claims this global ({ host, api }); the others return its api.
export const RUNNING = Symbol.for("dice-ddb-nice.running");
// Set to true by the prototype's entry as it loads (before any init hook), so a host that also
// carries the library (ddb-importer) leaves the dice to the prototype's copy.
export const PROTOTYPE = Symbol.for("dice-ddb-nice.prototype");

/**
 * The api of whichever copy of the library is running, or null before one starts.
 * @returns {DdbDiceApi | null}
 */
export function runningApi() {
  return globalThis[RUNNING]?.api ?? null;
}

let started = false;
/**
 * Starts the library for a host module (options: config.mjs configure). Call it from the host's
 * init hook: settings are registered at once, the sets' files are fetched straight away and the
 * sets register when Dice So Nice is ready. Without Dice So Nice only the settings and the
 * Polyhedron integration (when Polyhedron is active) start. Returns api; when another module
 * already runs the library, returns that one's api (api.host names the module) and starts nothing.
 * @returns {DdbDiceApi}
 */
export function startDdbDice(options = {}) {
  if (started) return api;
  const running = globalThis[RUNNING];
  if (running) {
    log.info(`${running.host} already runs the D&D Beyond dice; ${options.moduleId ?? "this module"} uses it`);
    return running.api;
  }
  started = true;
  configure(options);
  globalThis[RUNNING] = { host: HOST.moduleId, api };
  registerSettings();
  TUNING.toneMapped = getSetting("toneMapping");
  if (HOST.styles) {
    for (const sheet of STYLESHEETS) {
      const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: asset(sheet) });
      document.head.append(link);
    }
  }
  Object.assign(api, {
    host: HOST.moduleId,
    dsnActive: !!game.modules.get("dice-so-nice")?.active,
    openPicker: (opts) => new DdbDicePicker(opts).render(true),
    openSettings: () => new DiceSettingsConfig().render(true),
  });
  // Polyhedron gets the same sets as its own imported dice, with or without Dice So Nice.
  startPolyhedron(api);
  if (!api.dsnActive) return api;
  loading = Promise.all([loadSets(), loadDsnApi()]).then(([data]) => (loaded = data));
  loading.catch((err) => log.error("loading failed", err));
  Hooks.once("diceSoNiceReady", onDiceSoNiceReady);
  return api;
}

// systemId -> { set, manifest, infos: Map(die -> dieInfo), bank, shapes }
const registry = new Map();

// Transmissive DDB materials must be MeshPhysicalMaterial. The glTF gives standard ones and DSN
// ignores what a process callback returns, so the swap happens in DiceSystem's own method. Made
// once Dice So Nice's API is loaded (dsn-api.mjs).
let DdbDiceSystem = null;
const ddbDiceSystemClass = () => (DdbDiceSystem ??= class extends DSN.DiceSystem {
  constructor(id, name, mode, group, infos) {
    super(id, name, mode, group);
    this.ddbInfos = infos;
  }

  processMaterial(type, material, appearance) {
    return super.processMaterial(
      type,
      physicalFor(material, this.ddbInfos.get(type)?.materialFor(material.name)),
      appearance,
    );
  }
});

// DSN fires diceSoNiceReady with Hooks.call, which does not await async listeners, and then
// goes on to preload presets and restore persistent dice. Anything registered after an await
// misses that, so persistent dice saved with a DDB system come back as standard dice. So all
// fetching (and Dice So Nice's API import) starts in startDdbDice, at the host's init (long
// before DSN is ready: it waits for Foundry's ready and its own textures), and the hook below
// registers synchronously.
let loaded = null;
let loading = null;
async function loadSets() {
  const listed = await listRegistrySets();
  // Only the sets the picker added are fetched (their manifests, overrides, shaders and colliders):
  // the rest would be dropped by setsToRegister anyway, and a choice change needs a reload to
  // reach Dice So Nice either way. The world setting is readable at the host's init.
  const sets = setsToRegister(listed.map((set) => ({ set })), getEnabledSets()).map(({ set }) => set);
  const [manifests, derived] = await Promise.all([
    Promise.all(sets.map((set) => loadManifest(set.path, set.manifest, set.id, set.bundles).then(
      (manifest) => ({ set, manifest }),
      (err) => {
        log.warn(`skipping ${set.path}: ${err.message}`);
        return null;
      },
    ))),
    Promise.all(sets.map(fetchColliders)),
  ]);
  return {
    shapes: new Map(),
    sets: manifests.filter(Boolean),
    listed: listed.length,
    derived: new Map(sets.map((set, i) => [set.id, derived[i]])),
  };
}

// DDB meshes, made to match the collider (see model-prep.mjs). DSN loads a model file once, so
// dice that share one (Cathedral's d10 and d100) share its preparation.
const preparedModels = new WeakMap(); // glTF scene -> { rig, frame, animations }
function onModelLoaded(preset) {
  const entry = registry.get(preset.system);
  const scene = preset.model?.scene;
  if (!entry || !scene) return;
  const info0 = entry.infos.get(preset.type);
  if (!scene.userData.ddbPrepared) {
    const animations = preset.model.animations ?? [];
    const clips = new Map(
      [...(info0?.resultClips ?? [])]
        .map(([v, name]) => [v, animations.find((c) => c.name === name)])
        .filter(([, c]) => c),
    );
    const rest = info0?.restClip ? animations.find((c) => c.name === info0.restClip) : null;
    // The dice's own glTF clips (die-clips.mjs) play on an animated copy of the model.
    const rig = [...entry.infos.values()].some((i) => dieClipNames(i, animations).size > 0);
    const prepared = prepareModel(
      scene,
      entry.shapes.dice[preset.type],
      DDB_TO_DSN_SCALE,
      info0?.hiddenMaterials,
      clips,
      rest,
      { rig },
    );
    preparedModels.set(scene, { rig: prepared.rig, frame: prepared.frame, animations });
    scene.userData.ddbPrepared = true;
    // DSN plays a model's first glTF animation clip on every die. DDB's clips (idle loops, rigs)
    // animate node transforms that prepareModel has baked into the geometry, so playing them on
    // the die would scale parts wildly (Elder Flame's core at x240). DDB effects run from the
    // manifest.
    if (animations.length) preset.model.animations = [];
  }
  const kept = preparedModels.get(scene);
  if (info0 && kept?.rig) {
    const names = dieClipNames(info0, kept.animations);
    keepDieClips(
      info0,
      kept.rig,
      kept.frame,
      new Map(kept.animations.filter((c) => names.has(c.name)).map((c) => [c.name, c])),
    );
  }
  // Warm the textures (and sibling models) for this die while DSN finishes loading.
  // A texture that fails here fails again, and is reported, when a material asks for it.
  if (info0) for (const url of info0.textureUrls) entry.bank.get(url).catch(() => undefined);
  if (info0) preloadSiblings(info0);
}

// DDB's triggers on one die: its own sounds, animations and particles, and its sibling models',
// then the animations started (chainedTriggers).
function fireTriggers(dicemesh, info, bank, triggers, value, { sounds = true } = {}, depth = 0) {
  if (sounds) playTriggerSounds(info, triggers);
  const started = playTriggerAnimations(dicemesh, info, triggers, value);
  playParticles(dicemesh, info, bank, triggers, value);
  started.push(...fireSiblingTriggers(dicemesh, triggers, value));
  chainTriggers(dicemesh, info, bank, started, triggers, value, depth);
}
function chainTriggers(dicemesh, info, bank, started, triggers, value, depth) {
  const next = chainedTriggers(started, triggers);
  if (next.length && depth < MAX_TRIGGER_CHAIN) fireTriggers(dicemesh, info, bank, next, value, {}, depth + 1);
}

// DDB's removal on one die: looping particles stop, the removal triggers play (sounds apart) and
// the die dissolves.
function removeDie(mesh, info, bank, value, triggers = removalTriggersFor(mesh.notation?.type, value)) {
  mesh.userData.ddbRemoved = true;
  stopParticles(mesh);
  removeResultLabel(mesh);
  fireTriggers(mesh, info, bank, triggers, value, { sounds: false });
  startDissolve(mesh, ownMaterial, addTick);
}

// Seconds left of a die's DDB effects: its own (markBusy) and its sibling models'.
const effectsLeft = (mesh) => Math.max(busyFor(mesh), siblingTimeLeft(mesh));
// Seconds left of the animations DSN's hide waits for: sibling models and the die's own clips.
const animationTimeLeft = (mesh) => Math.max(siblingTimeLeft(mesh), dieClipTimeLeft(mesh));

// --- DSN special effects (sfx.mjs) ---

const faces = (type) => (type === "d100" ? 10 : parseInt(String(type).slice(1)) || 20);
const sfxTriggers = (kind, type, value, variant) => {
  if (kind !== "removal") return [kind];
  const v = { crit: faces(type), fail: 1, other: 2 }[variant] ?? value;
  return removalTriggersFor(type, v);
};
// Does this die info do anything on these triggers?
const hits = (list, triggers) => expandAll(list).some((a) => triggers.includes(a.trigger));
const expandAll = (list) => (list ?? []).flatMap((a) => (a.choices ? a.choices.flat() : [a]));
const hasEffect = (info, triggers) =>
  hits(info.animations, triggers) ||
  hits(info.particles, triggers) ||
  hits(info.sounds, triggers) ||
  (info.siblings ?? []).some((s) => hits(s.animations, triggers) || hits(s.sounds, triggers));
const KIND_TRIGGERS = {
  maxRoll: ["maxRoll"],
  minRoll: ["minRoll"],
  removal: REMOVAL_TRIGGERS,
};
// Effects that show on any die: sibling models and particles (die animations need the set's die).
const portableEffect = (info, triggers) => hits(info.particles, triggers)
  || (info.siblings ?? []).some((s) => hits(s.animations, triggers) || hits(s.sounds, triggers));

// Registered sets with an effect of this kind that shows on any die, for the effect's set list.
// Others (die animations, sounds alone) play through "the die's own set".
function setsWithEffect(kind) {
  const out = [];
  for (const [id, entry] of registry) {
    if ([...entry.infos.values()].some((info) => portableEffect(info, KIND_TRIGGERS[kind]))) {
      out.push({ id, name: entry.set.name });
    }
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

// Effects of a set played on another die are sized by that die's radius against the set's own
// die of the type the effects come from: its collider's circumradius in DDB units (a d20 is about
// 1.1). A die's DDB unit in its parent's space.
const colliderRadius = (shape) => Math.max(0, ...(shape?.vertices ?? []).map((v) => Math.hypot(...v))) || 1.1;
function unitFor(mesh, ddbRadius) {
  mesh.updateWorldMatrix(true, true);
  const toParent = mesh.parent.matrixWorld.clone().invert();
  const m = toParent.clone();
  const c = mesh.position.clone();
  let r = 0;
  mesh.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.visible || o.name.startsWith("ddbParticles:")) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const bs = o.geometry.boundingSphere;
    m.copy(toParent).multiply(o.matrixWorld);
    r = Math.max(r, c.clone().sub(bs.center.clone().applyMatrix4(m)).length() + bs.radius * m.getMaxScaleOnAxis());
  });
  return r > 0 ? r / ddbRadius : DDB_TO_DSN_SCALE;
}

// Shrinks a die that has no DDB dissolve over DDB's die removal timing (frames 40 to 80).
function shrinkDie(mesh) {
  const base = mesh.scale.clone();
  let time = 0;
  markBusy(mesh, 80 / 30);
  addTick(mesh, (dt) => {
    time += dt;
    const k = 1 - Math.min(1, Math.max(0, (time * 30 - 40) / 40));
    mesh.scale.copy(base).multiplyScalar(Math.max(k, 1e-4));
    if (k <= 0) mesh.visible = false;
    return k > 0;
  });
}

/** Plays a set's maxRoll, minRoll or removal effects on any DSN die (sfx.mjs). */
async function playEffect(mesh, systemId, kind, variant, { muted = false } = {}) {
  const own = registry.get(mesh?.userData?.system);
  const entry = systemId ? registry.get(systemId) : own;
  const type = mesh?.notation?.type;
  if (!entry || !type || !mesh.parent) return false;
  const rolled = expectedValue(mesh);
  const value = kind === "maxRoll" ? faces(type) : kind === "minRoll" ? 1 : rolled;
  const triggers = sfxTriggers(kind, type, value, variant);
  const sounds = !muted && game.dice3d?.box?.soundManager?.sounds !== false;

  // A die of the set itself: as on a real roll or removal.
  if (entry === own) {
    const info = own.infos.get(type);
    if (!info || !hasEffect(info, triggers)) return false;
    if (kind === "removal") {
      if (mesh.userData.ddbRemoved) return false;
      if (sounds) playTriggerSounds(info, triggers);
      removeDie(mesh, info, own.bank, value, triggers);
    } else fireTriggers(mesh, info, own.bank, triggers, value, { sounds });
    return true;
  }

  // Any other die: the set's sibling models and particles (its die of this type, else one that
  // has them), at this die's size.
  const infos = [entry.infos.get(type), entry.infos.get("d20"), ...entry.infos.values()].filter(Boolean);
  const info = infos.find((i) => portableEffect(i, triggers)) ?? infos.find((i) => hasEffect(i, triggers));
  if (!info) return false;
  if (sounds) playTriggerSounds(info, triggers);
  detachSiblings(mesh, SFX);
  const unit = unitFor(mesh, colliderRadius(entry.shapes.dice[info.die]));
  // Particles ride in the die's own frame: DDB units in its model units.
  const particleUnit = { unit: unit / (mesh.scale.x || 1) };
  const chain = (started, fired, v, depth = 0) => {
    const next = chainedTriggers(started, fired);
    if (!next.length || depth >= MAX_TRIGGER_CHAIN) return;
    playParticles(mesh, info, entry.bank, next, v, particleUnit);
    chain(fireSiblingTriggers(mesh, next, v, SFX), next, v, depth + 1);
  };
  attachSiblings(mesh, {
    info, bank: entry.bank, id: systemId, setId: entry.set.id, type: info.die, shape: entry.shapes.dice[info.die],
    unit, chain,
  }, SFX);
  settleSiblings(mesh, SFX);
  // The set's die animations do not play on this die, but their names still fire as triggers:
  // the models answer to them (Themberchaud's resting dragon shrinks away on "dieRemoval").
  const v = ddbValue(info.die, value);
  const dieStarted = expandAnimations(info.animations)
    .filter((a) => triggers.includes(a.trigger) && (a.value === undefined || a.value === v)).map((a) => a.name);
  if (kind === "removal" && own) {
    // Another DDB set's die: its own removal is replaced by this one.
    mesh.userData.ddbRemoved = true;
    stopParticles(mesh);
    removeResultLabel(mesh);
  }
  playParticles(mesh, info, entry.bank, triggers, value, particleUnit);
  chain([...fireSiblingTriggers(mesh, triggers, value, SFX), ...dieStarted], triggers, value);
  if (kind === "removal") {
    let dissolves = false;
    mesh.traverse((o) => {
      if (o.isMesh && o.material?.defines?.DDB_DISSOLVE !== undefined) dissolves = true;
    });
    if (dissolves) startDissolve(mesh, ownMaterial, addTick);
    else shrinkDie(mesh);
  }
  return true;
}

function onDiceSoNiceReady(dice3d) {
  if (loaded) return start(dice3d, loaded);
  // Only if the fetches above are slower than Foundry + DSN startup. Rolls work, but persistent
  // dice restored before this point keep DSN's standard look until they are re-added.
  log.warn("data not loaded when Dice So Nice became ready; registering late");
  // loading failures are logged where loading is created (startDdbDice)
  loading.then((data) => start(dice3d, data)).catch(() => undefined);
}

/** The sets to register: those with colliders, limited to the picker's choice (null: all of them). */
export function setsToRegister(sets, enabled) {
  return enabled ? sets.filter(({ set }) => enabled.includes(set.id)) : sets;
}

// Everything the library does to Dice So Nice starts here, and only when there is at least one
// D&D Beyond set to register. With none (nothing downloaded, no colliders, or every set turned off
// in the picker) Dice So Nice is left exactly as it is: no shapes, systems, model hook, special
// effects or libWrapper wrappers. A world with the host module active but no dice cannot have Dice
// So Nice broken by this library.
function start(dice3d, data) {
  try {
    const colliders = chooseColliders(data);
    const chosen = setsToRegister(data.sets, getEnabledSets());
    if (!chosen.length) {
      log.info(`no D&D Beyond dice sets to register (${data.listed ?? data.sets.length} downloaded): Dice So Nice is left untouched`);
      return;
    }
    // Before any die model loads (sub-surface sets need it; see physicalFor).
    loadPhysicalClass(dice3d.DiceFactory.loaderGLTF).catch((err) =>
      log.warn("no MeshPhysicalMaterial, sub-surface transmission off", err),
    );
    // DDB's tray environment (material.mjs DDB_ENV); dice built before it loads keep DSN's.
    (async () => {
      const urls = environmentUrls();
      for (const url of urls) {
        if (!(await fetch(url, { method: "HEAD" }).catch(() => null))?.ok) continue;
        return loadEnvironment(new TextureBank(dice3d, [url]), url);
      }
      log.warn(`DDB tray environment not found (${urls.join(", ")}): DSN's lighting is used`);
    })();
    // Before the presets below, so the models they load (persistent dice too) are prepared.
    Hooks.on("diceSoNiceModelLoaded", onModelLoaded);
    register(dice3d, data, chosen, colliders);
  } catch (err) {
    log.error("registration failed", err);
  }
}

// Per set and die, its derived collider, shared under a "derived:<hash>" key by identical dice.
// A set without colliders registers nothing (its dice would have no shape).
function chooseColliders(data) {
  let count = 0;
  data.sets = data.sets.filter(({ set }) => {
    const derived = data.derived?.get(set.id)?.dice ?? {};
    set.shapes = {};
    for (const [die, c] of Object.entries(derived)) {
      const key = colliderKey(c);
      if (!data.shapes.has(key)) data.shapes.set(key, { dice: {} });
      data.shapes.get(key).dice[die] = c;
      set.shapes[die] = key;
      count++;
    }
    if (!Object.keys(set.shapes).length) log.warn(`${set.name ?? set.id}: no colliders (colliders/<set id>.json in its root), skipped`);
    return Object.keys(set.shapes).length > 0;
  });
  return { count };
}

// chosen: the sets to register (setsToRegister, never empty); colliders: chooseColliders' count.
function register(dice3d, data, chosen, colliders) {
  try {
    // Only the chosen sets' colliders become Dice So Nice shapes.
    const used = new Map(); // shape file -> dice used from it
    for (const { set } of chosen) {
      for (const [die, file] of Object.entries(set.shapes)) {
        if (!used.has(file)) used.set(file, new Set());
        used.get(file).add(die);
      }
    }
    for (const [file, dice] of used) registerShapes(dice3d, data.shapes.get(file), [...dice], file);

    for (const { set, manifest } of chosen) {
      // This set's colliders, die by die (they can come from different files).
      const shapes = {
        dice: Object.fromEntries(
          Object.entries(set.shapes).map(([die, file]) => [die, data.shapes.get(file)?.dice[die]]),
        ),
      };
      const shapeNames = Object.fromEntries(
        Object.entries(set.shapes).map(([die, file]) => [die, shapeName(die, file)]),
      );
      const id = systemId(set.path, set.manifest);
      const infos = new Map();
      for (const die of DIE_TYPES) {
        const info = manifest.dieInfo(die);
        if (info) infos.set(die, info);
      }
      const urls = [...infos.values()].flatMap((i) => i.textureUrls);
      const bank = new TextureBank(dice3d, urls);
      registry.set(id, { set, manifest, infos, bank, shapes });

      const system = new (ddbDiceSystemClass())(id, set.name, "default", "D&D Beyond", infos);
      // Called once per distinct material of the die's model, with DSN's clone of it (glTF name kept).
      system.registerProcessMaterialCallback((diceType, material) => {
        const info = infos.get(diceType);
        if (info) applyDdbMaterial(material, info.materialFor(material.name), bank);
      });
      system.registerBeforeShaderCompileCallback((shader, material) => patchShader(shader, material));
      const checkResult = makeResultChecker(shapes);
      // A die enters the throw: DDB's rollBegin (sounds, particles).
      system.on(DSN.DiceSystem.DICE_EVENT_TYPE.SPAWN, (event) => {
        const dicemesh = event.dice;
        const info = infos.get(dicemesh?.notation?.type);
        if (!info) return;
        scaleAttenuation(dicemesh);
        syncLights(game.dice3d?.box?.diceScene);
        startLiquidWobble(dicemesh, ownMaterial, addTick);
        const type = dicemesh.notation.type;
        attachSiblings(dicemesh, {
          info, bank, id, setId: set.id, type, shape: shapes.dice[type],
          // Animations started by triggers that waited for the models.
          chain: (started, triggers, value) => chainTriggers(dicemesh, info, bank, started, triggers, value, 0),
        });
        fireTriggers(dicemesh, info, bank, ["rollBegin"]);
        // DSN holds its hide while this die's sibling animations, then its removal, play (sfx.mjs).
        queueHold(dicemesh, {
          hold: (!!info.siblings?.length || hasResultClips(info)) && featureEnabled("holdForAnimations"),
          removal: featureEnabled("removalBeforeFade"),
        });
      });
      system.on(DSN.DiceSystem.DICE_EVENT_TYPE.RESULT, (event) => {
        checkResult(event);
        const dicemesh = event.dice;
        const type = dicemesh?.notation?.type;
        const info = infos.get(type);
        const value = expectedValue(dicemesh);
        if (dicemesh && value) {
          setDieResult(dicemesh, value, ownMaterial, resultTop(shapes.dice[type], type, value));
          applyResultPose(dicemesh, value);
        }
        if (info) {
          fireTriggers(dicemesh, info, bank, triggersFor(type, value), value);
          settleSiblings(dicemesh);
          showResultLabel(dicemesh, info, bank, value);
        }
      });
      dice3d.addSystem(system, "default");

      for (const [die, info] of infos) {
        if (!shapeNames[die] || !shapes.dice[die]) continue;
        const faces = parseInt(die.slice(1));
        const labels = die === "d100"
          ? ["10", "20", "30", "40", "50", "60", "70", "80", "90", "00"]
          : Array.from({ length: faces }, (_, i) => String(i + 1));
        dice3d.addDicePreset({
          type: die,
          labels,
          modelFile: info.modelUrl,
          system: id,
        }, shapeNames[die]);
      }
      log.debug(`registered ${set.name} (${id}): ${[...infos.keys()].join(", ")}`);
    }

    // DSN's dice box (and its sound manager) may not exist yet at diceSoNiceReady.
    const on = {
      // DDB's removal: looping particles stop, the dieRemoved ones (and animations) play, and the
      // die dissolves before DSN fades the canvas out (it waits for `busy`).
      remove: (mesh, info, value) => {
        stopParticles(mesh);
        removeResultLabel(mesh);
        const entry = registry.get(mesh?.userData?.system);
        if (!info || !entry) return;
        // Removal sounds are played by dsn-wrappers.mjs.
        removeDie(mesh, info, entry.bank, value);
      },
      busy: effectsLeft,
      cleared: (box) => sweepParticles(box.scene),
    };
    // DSN method wrappers (libWrapper), each behind a switch in the integration settings menu.
    installWrappers({ registry, ...on });
    installSfx(dice3d, { sets: setsWithEffect, play: playEffect, busy: effectsLeft });
    installHoldSfx(dice3d, { timeLeft: animationTimeLeft, busy: effectsLeft, remove: removeDdbDie });
    // Safety net for particles left behind when the removal wrappers are switched off.
    Hooks.on("diceSoNiceRollStart", () => sweepParticles(game.dice3d?.box?.scene));
    log.info(`registered ${chosen.length} of ${data.listed ?? data.sets.length} DDB dice sets (${colliders.count} dice colliders)`);
    // Compile the chosen sets' shaders now rather than on their first roll (warmup.mjs).
    warmDice(dice3d, (id) => registry.has(id)).catch((err) => log.debug("shader warm-up failed", err));
    Object.assign(api, {
      registry, shapes: data.shapes, stats, verifyFaces, TUNING, EMISSIVE_BOOST, BLOOM_LEVEL,
      // Generic colliders for one registered set, derived in the browser (as a download would).
      deriveColliders: async (setId) => {
        const entry = [...registry.values()].find((e) => e.set.id === setId);
        if (!entry) throw new Error(`no registered set ${setId}`);
        const get = (f) => fetch(asset(`derive/${f}`)).then((r) => r.json());
        const [template, hints] = await Promise.all([get("template.json"), get("hints.json")]);
        const loader = dice3d.DiceFactory.loaderGLTF;
        return deriveSet(entry.manifest.manifest, {
          template,
          hints: hintsFor(hints, entry.set.path, entry.set.manifest),
          modelUrl: (die) => entry.infos.get(die)?.modelUrl,
          loadGltf: (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej)),
        });
      },
    });
  } catch (err) {
    log.error("registration failed", err);
  }
}
