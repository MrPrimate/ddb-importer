// D&D Beyond dice materials on Polyhedron's dice (polyhedron-3d-dice 0.4.3+): the same material
// and shader patch Dice So Nice's dice get (material.mjs), applied through Polyhedron's
// polyhedron.importedMaterial hook to the dice polyhedron.mjs exports.
//
// The exported model's plain manifest materials carry baked textures (numbers, metal and
// roughness), so a die still looks right without this; its other materials are the model's own.
// When the hook runs for a built material (its glTF extras, now userData, list the baked slots),
// the slots get the model's own maps back and the material is rebuilt from the manifest as for
// Dice So Nice, which applies it over the glTF material: live numbers (atlas, outline, bump),
// marble, glitter, opacity textures, emissive. A kept material (node graphs, custom and
// procedural shaders, potion liquid, nebulas, mist) is found by its glTF name and built the same
// way; those shaders write their own colour, so Polyhedron's fade is put back on it.
//
// Polyhedron's constraints, and how they are met:
// - The hook is synchronous and runs once per model, when the model first loads; Polyhedron then
//   clones the material for every die. So each chosen set's manifest and textures are loaded
//   ahead (from init), and textures are assigned at once (TextureBank.peek). The sets in use load
//   first (the user's own, which Polyhedron warms at ready, then other users' and actors'; see
//   polyhedron-format.mjs setsInUse), the rest two at a time after them. Polyhedron's loads of
//   our models wait for their set (gateModelLoads: its GLTFLoader class's loadAsync is wrapped,
//   at most GATE_MS), and a set asked for that way loads next.
//   A model that still loads before its set is ready (a set that took longer than that) gets
//   the baked look, which is flat white for a procedural emissive (Everlasting Rime): its
//   materials are rebuilt once the set is ready, and Polyhedron's pooled dice of the set, cloned
//   from the baked look, are dropped so new ones are cloned (applyLate, Polyhedron internals).
//   Dice already on the table keep the baked look, and are dropped as they come back.
// - three copies userData as JSON when it clones a material, so the patch's uniforms (textures,
//   colours) cannot live there: they stay in a closure the shader callback reads, shared by every
//   clone of the die.
// - Polyhedron keys each die's program and appends ours (customProgramCacheKey), and copies
//   onBeforeCompile and onBeforeRender to every die.
// - opacity drives Polyhedron's fade: it is left at 1 (a see-through die keeps its alpha map).
// - Polyhedron's lights and environment stay: Dice So Nice's light swap and DDB's tray panorama
//   are not used.
// - The geometry is Polyhedron's die, not DDB's model units: the patch is given the scale between
//   them (from the die's fit and Polyhedron's shape), so marble and number bump keep DDB's size.
//
// Not carried over: the potion liquid's wobble (it stays level). The result glow, animations,
// particles, sounds and sibling models are polyhedron-effects.mjs'.

import { LIB_ID, polyhedronApi } from "./config.mjs";
import { plainMaterial, exportedSetOf } from "./polyhedron-format.mjs";
import { DIE_TYPES } from "./sets.mjs";
import { loadManifest } from "./manifest.mjs";
import { applyDdbMaterial, patchShader } from "./material.mjs";
import { TextureBank } from "./three.mjs";
import { dieClipNames } from "./die-clips.mjs";
import { log } from "./log.mjs";

const HOOK = "polyhedron.importedMaterial";
// Bumped when the patch changes, so Polyhedron's program cache does not reuse an older program.
const PROGRAM_VERSION = 3;

// set id -> { infos: Map(die -> dieInfo), own: Map(die -> Map(glTF material name -> the model's
// own material)), aliases: Map(die -> Map(glTF material name -> node names drawn with it)), rigs:
// Map(die -> model kept for its clips), bank, loader } once its manifest, models and textures are in.
const prepared = new Map();
const pending = new Map();
// set id -> [{ material, context }] the hook saw before the set was prepared (see the header),
// and every set that has had any (shaderStatus).
const late = new Map();
const lateSeen = new Set();
// Dice of a set rebuilt late that were in a roll at the time (dropStaleDie).
const staleInPlay = new WeakSet();
const shapeOf = (id) => polyhedronApi()?.getShape?.(id);
// Seconds, for the patch's time-driven features (marble flow, number pulse); set as dice draw.
const TIME = { value: 0 };
/** The clock TIME runs on (seconds), for result times set elsewhere. */
export const now = () => performance.now() / 1000;
/** The time uniform (seconds) of every DDB shader on Polyhedron's dice. */
export const clock = TIME;
/** A prepared set's TextureBank (three.mjs), or null while it is not ready. */
export const preparedBank = (setId) => prepared.get(setId)?.bank ?? null;
/** The GLTFLoader (Polyhedron's) a prepared set was loaded with, or null while it is not ready. */
export const preparedLoader = (setId) => prepared.get(setId)?.loader ?? null;
/**
 * A prepared die's model as loaded ({ scene, clips: Map name -> AnimationClip }) when its manifest
 * plays glTF clips of it (die-clips.mjs), else null.
 */
export const preparedRig = (setId, type) => prepared.get(setId)?.rigs?.get(type) ?? null;

/** A prepared set's dieInfo for one die (manifest.mjs), or null while it is not ready. */
export const preparedDie = (setId, type) => prepared.get(setId)?.infos.get(type) ?? null;

/**
 * The glTF node names drawn with each of a model's materials, by material name: DDB's animations
 * target nodes by name (a multi-primitive mesh's parts: its parent's). A primitive with no glTF
 * material is drawn with DDB's "default" one, the name Polyhedron's part for it carries
 * (Themberchaud's lava core, which its crit shrinks with the rest of the die).
 */
export function materialNodeNames(scene) {
  const names = new Map();
  scene.traverse((o) => {
    for (const m of [o.material].flat()) {
      if (!m) continue;
      const name = m.name || "default";
      if (!names.has(name)) names.set(name, new Set());
      for (const n of [o.name, o.parent?.name]) if (n) names.get(name).add(n);
    }
  });
  return names;
}

/** The glTF node names drawn with one of a die's materials (Polyhedron merges them into one part). */
export const preparedAliases = (setId, type, material) => [
  ...(prepared.get(setId)?.aliases?.get(type)?.get(material) ?? []),
];

// Manifest texture keys applyDdbMaterial loads as sRGB colour; the refraction texture is loaded both
// ways (sRGB as the colour map of glass without albedo, linear as a transmission map).
const SRGB_ONLY = new Set(["albedoTexture", "emissiveTexture", "glitterPatternTexture"]);
const BOTH = new Set(["refractionTexture"]);
/** The colour spaces (srgb flags) a manifest texture is preloaded in. */
export const textureSpaces = (key) => (BOTH.has(key) ? [false, true] : [SRGB_ONLY.has(key)]);

/**
 * The textures a manifest material loads through the set's bank ({ url, srgb } per load, as
 * applyDdbMaterial asks for them): its texture slots, its custom and procedural shaders'
 * samplers and its node graph's textures.
 */
export function materialTextures(info) {
  if (!info) return [];
  const samplers = (spec) =>
    (spec?.uniforms ?? [])
      .filter((u) => u.type === "sampler2D" && typeof u.value === "string")
      .map((u) => ({ url: u.value, srgb: false }));
  return [
    ...Object.entries(info.textures ?? {}).filter(([, url]) => typeof url === "string")
      .flatMap(([key, url]) => textureSpaces(key).map((srgb) => ({ url, srgb }))),
    ...samplers(info.custom),
    ...samplers(info.procEmissive),
    ...(info.node?.textures ?? []).filter((t) => typeof t.url === "string").map((t) => ({ url: t.url, srgb: false })),
  ];
}

/**
 * Polyhedron's die units per DDB model unit for one die: the mean distance of its reading faces
 * (vertex mode: every face) from its centre, over the fit's inradius, as Polyhedron scales an
 * imported model (its imported/format.js analyzeModel). shape: Polyhedron.getShape's ({ faces with
 * their offset, reads with the faces they are read from, readMode }). Null when either is missing.
 */
export function modelScale(shape, fit) {
  if (!shape?.faces?.length || !(fit?.inradius > 0)) return null;
  const faces = shape.readMode === "vertex" ? shape.faces : (shape.reads ?? []).map((r) => shape.faces[r.faces?.[0]]);
  const offsets = faces.map((f) => f?.offset).filter(Number.isFinite);
  if (!offsets.length) return null;
  return offsets.reduce((s, x) => s + x, 0) / offsets.length / fit.inradius;
}

/**
 * Loads a set's manifest and every texture its dice use, through Polyhedron's GLTFLoader (so the
 * textures are its three's). Resolves when done; a failure leaves the set on its baked look.
 */
export function prepareSet(set) {
  if (prepared.has(set.id)) return Promise.resolve();
  if (!pending.has(set.id)) {
    pending.set(set.id, (async () => {
      const poly = polyhedronApi();
      const { loader } = (await poly?.loaders?.()) ?? {};
      if (!loader) return;
      const { dieInfo } = await loadManifest(set.path, set.manifest, set.id, set.bundles);
      const infos = new Map(DIE_TYPES.map((die) => [die, dieInfo(die)]).filter(([, info]) => info));
      const materials = [...infos.values()].flatMap((info) => [...info.materials.values()]);
      // Every texture the dice use (particles and the like load when first used); the materials'
      // are loaded now, as their hook is synchronous.
      const urls = [
        ...new Set([
          ...materials.flatMap((m) => materialTextures(m).map((t) => t.url)),
          ...[...infos.values()].flatMap((i) => i.textureUrls ?? []),
        ]),
      ];
      const bank = new TextureBank(null, urls, loader);
      const own = new Map();
      const aliases = new Map();
      const rigs = new Map();
      await Promise.all([
        ...materials.flatMap((m) => materialTextures(m).map(({ url, srgb }) => bank.get(url, { srgb }))),
        // Sibling model textures (siblings.mjs builds their materials as the die's): loaded
        // before their programs are compiled, so a texture arriving later does not recompile one.
        ...[...infos.values()].flatMap((i) => i.siblings ?? []).flatMap((sib) => [...sib.materials.values()])
          .flatMap((m) => Object.entries(m?.textures ?? {})).filter(([, url]) => typeof url === "string")
          .flatMap(([key, url]) => textureSpaces(key).map((srgb) => bank.get(url, { srgb }))),
        // Particle sprites (particles.mjs loads them linear): without them a first roll's
        // particles draw as plain squares until they arrive.
        ...[...infos.values()].flatMap((i) => i.particles ?? [])
          .flatMap((e) => [e.texture, ...Object.values(e.uniforms ?? {})])
          .filter((url) => typeof url === "string" && urls.includes(url)).map((url) => bank.get(url)),
        // The model's own materials: what the baked slots go back to (Dice So Nice starts from them).
        ...[...infos].map(([die, info]) => loader.loadAsync(info.modelUrl).then((gltf) => {
          // A model whose clips the manifest plays is kept whole: they play on a copy of it.
          const clipNames = dieClipNames(info, gltf.animations ?? []);
          if (clipNames.size) {
            rigs.set(die, {
              scene: gltf.scene,
              clips: new Map(gltf.animations.filter((c) => clipNames.has(c.name)).map((c) => [c.name, c])),
            });
          }
          const byName = new Map();
          aliases.set(die, materialNodeNames(gltf.scene));
          gltf.scene.traverse((o) => {
            for (const m of [o.material].flat()) {
              if (m?.name && !byName.has(m.name)) byName.set(m.name, m);
            }
            if (!clipNames.size) o.geometry?.dispose?.();
          });
          own.set(die, byName);
        })),
      ].map((p) => p.catch((err) => log.debug("Polyhedron material source not loaded", err))));
      prepared.set(set.id, { infos, own, aliases, bank, loader, rigs });
      applyLate(set.id);
    })().catch((err) => log.warn(`D&D Beyond materials for Polyhedron not ready for ${set.id}`, err))
      .finally(() => pending.delete(set.id)));
  }
  return pending.get(set.id);
}

// --- which sets load first, and holding Polyhedron's loads for them (see the header) ---------

// Sets waiting their turn (set id -> set entry), in order, and how many of them load at once.
const queued = new Map();
const AT_ONCE = 2;
let running = 0;
// The chosen sets' listing, which a held load waits for before it can find its set.
let listed = Promise.resolve();

function pump() {
  while (running < AT_ONCE && queued.size) {
    const [id, set] = queued.entries().next().value;
    queued.delete(id);
    running++;
    prepareSet(set).finally(() => {
      running--;
      pump();
    });
  }
}

/** Prepares first all at once, then rest AT_ONCE at a time in order (whenSetReady jumps the queue). */
export function prepareSets(first, rest) {
  for (const set of rest) if (!prepared.has(set.id)) queued.set(set.id, set);
  const ready = Promise.all(first.map(prepareSet));
  pump();
  return ready;
}

/**
 * For diagnosis (api.polyhedron.status): the set ids loaded, loading and waiting their turn, and
 * those Polyhedron built a die of before they were ready (late).
 */
export function shaderStatus() {
  return {
    prepared: [...prepared.keys()],
    loading: [...pending.keys()],
    queued: [...queued.keys()],
    late: [...lateSeen],
  };
}

/** Resolves once a set is prepared, or has failed or is not ours; starts it now if it is queued. */
async function whenSetReady(setId) {
  await listed;
  if (prepared.has(setId)) return;
  const set = queued.get(setId);
  if (set) {
    queued.delete(setId);
    await prepareSet(set);
  } else await pending.get(setId);
}

// How long Polyhedron's load of one of our models waits for its set.
export const GATE_MS = 10000;
const GATED = Symbol.for("dice-ddb-nice.gatedLoads");

/**
 * Holds Polyhedron's loads of our exported models until their set is prepared (at most
 * GATE_MS), so the importedMaterial hook, which runs once and synchronously as the model loads,
 * finds the set ready instead of leaving the baked look (applyLate). Polyhedron loads them with
 * its own GLTFLoader instance, so the class's loadAsync (Polyhedron.loaders' GLTFLoader) is
 * wrapped, for this export's files only. A stopgap until Polyhedron's hook can wait itself.
 */
export function gateModelLoads(GLTFLoader) {
  const proto = GLTFLoader?.prototype;
  if (typeof proto?.loadAsync !== "function" || proto[GATED]) return;
  const loadAsync = proto.loadAsync;
  proto.loadAsync = async function (url, onProgress) {
    const setId = exportedSetOf(url);
    if (setId && !prepared.has(setId)) {
      let timer = null;
      await Promise.race([
        whenSetReady(setId).catch(() => undefined),
        new Promise((resolve) => (timer = setTimeout(resolve, GATE_MS))),
      ]);
      clearTimeout(timer);
    }
    return loadAsync.call(this, url, onProgress);
  };
  proto[GATED] = true;
}

/**
 * Rebuilds one exported material from its manifest material (see the header). context: the
 * hook's { setId (our record id), type, shapeId, record }. setId: our DDB set id. Returns whether
 * the material was changed (false for a material the export kept as the model's own).
 */
export function applyToPolyhedron(material, { type, shapeId, record }, setId, shapeOf) {
  const baked = material.userData?.ddbBaked;
  const state = prepared.get(setId);
  const dieInfo = state?.infos.get(type);
  // A material the export built (its baked slots listed in its extras), or one it kept as the
  // model's own (node graphs, custom and procedural shaders), found by its glTF name.
  const info = Array.isArray(baked)
    ? dieInfo?.materials?.get(material.userData.ddbName)
    : dieInfo?.materialFor?.(material.name);
  if (!info?.props) return false;
  const plain = plainMaterial(info);
  const scale = modelScale(shapeOf?.(shapeId), record?.dice?.[type]?.fit);
  if (!scale) return false;
  const own = state.own.get(type)?.get(material.name);
  const before = {
    envMapIntensity: material.envMapIntensity, toneMapped: material.toneMapped, alphaMap: material.alphaMap,
    attenuationDistance: material.attenuationDistance,
  };
  // Built on a copy, so a failure part way leaves the baked material as it was.
  const work = material.clone();
  for (const slot of baked ?? []) if (slot in work) work[slot] = own?.[slot] ?? null;
  applyDdbMaterial(work, info, state.bank);
  const ddb = work.userData.ddb;
  delete work.userData.ddb;
  delete work.userData.ddbTextures;
  if (!ddb) return false;
  // copy() resets a standard material's defines to its own.
  const workDefines = { ...work.defines };
  material.copy(work);
  material.defines = workDefines;
  ddb.modelScale = { value: scale };
  ddb.time = TIME;
  // Polyhedron's bloom draws an imported die's glow from its emissive colour and map alone. A
  // procedural emissive (Everlasting Rime) is worked out in the shader, so that colour would bloom
  // the whole die white: the shader takes it from a uniform instead, and the material's own
  // emissive, what the bloom reads, goes black.
  if (ddb.procUniforms && !material.emissiveMap) {
    const colour = material.emissive.clone().multiplyScalar(material.emissiveIntensity);
    ddb.procUniforms.ddbProcEmissiveColor = { value: colour };
    material.emissive.setRGB(0, 0, 0);
    material.defines.DDB_PROC_EMISSIVE_COLOR = "";
  }

  // Polyhedron's lighting, environment and tone mapping stay.
  if (material.defines) delete material.defines.DDB_LIGHTS;
  material.envMap = null;
  material.envMapIntensity = (before.envMapIntensity ?? 1) * (info.props.environmentIntensity ?? 1);
  material.toneMapped = before.toneMapped;
  // Polyhedron fades dice with opacity; DDB's alpha stays in the alpha map it made from the glTF.
  material.opacity = 1;
  if (material.transparent && !material.alphaMap) material.alphaMap = before.alphaMap;
  if (material.isMeshPhysicalMaterial && material.transmission > 0) {
    const ss = info.props.subSurface ?? {};
    const mean =
      ss.minimumThickness !== undefined && ss.maximumThickness !== undefined
        ? (ss.minimumThickness + ss.maximumThickness) / 2
        : 5;
    material.thickness = mean * scale;
    material.attenuationDistance = before.attenuationDistance;
  }

  // Polyhedron clones this material per die, and a standard material's clone resets its defines,
  // so ours are handed to every compile here (the program key is ours per set and die).
  const defines = Object.fromEntries(Object.entries(material.defines ?? {}).filter(([k]) => k.startsWith("DDB_")));
  const name = material.name;
  material.onBeforeCompile = (shader) => {
    shader.defines = { ...shader.defines, ...defines };
    patchShader(shader, { userData: { ddb }, defines, name });
    // The shader materials write their own colour: Polyhedron's fade (opacity) goes back on it.
    if (!plain) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <dithering_fragment>",
        "gl_FragColor.a *= opacity;\n#include <dithering_fragment>",
      );
    }
  };
  const key = `ddb${PROGRAM_VERSION}-${setId}-${type}-${material.name || info.name}`;
  material.customProgramCacheKey = () => key;
  // The result glow is per die (polyhedron-effects.mjs sets userData.ddbResult on a settled
  // die), but the uniforms are shared by every clone: each die's values go in as it is drawn.
  // Every die has its own material, so three uploads them for each draw.
  material.onBeforeRender = (_renderer, _scene, _camera, _geometry, object) => {
    TIME.value = now();
    if (!ddb.numberEvent) return; // the shader materials have no result glow
    // The die mesh: a part's parent, or the die an animated copy of the model rides in.
    let die = object;
    while (die && !die.userData?.imported && die.parent) die = die.parent;
    const result = die?.userData?.ddbResult;
    ddb.numberEvent.value = result ? 2 : 0;
    ddb.numberEventTime.value = result?.time ?? 0;
    ddb.numberTop.value = result?.top ?? [0, 0, 0];
  };
  return true;
}

/**
 * Rebuilds the materials Polyhedron built before the set was prepared, and drops its pooled dice
 * of the set (DiceBox.assets.pool, and each model's cached fade material: Polyhedron internals) so
 * the next dice are cloned from the rebuilt materials.
 */
function applyLate(setId) {
  const waiting = late.get(setId);
  if (!waiting) return;
  late.delete(setId);
  const records = new Set();
  for (const { material, context } of waiting) {
    try {
      if (applyToPolyhedron(material, context, setId, shapeOf)) {
        // Polyhedron marks an opaque base material after the hook (its baseMaterial) and keeps
        // such materials opaque at rest; the rebuild may have made this one transparent.
        material.userData.solid = !material.transparent;
        material.needsUpdate = true;
      }
    } catch (err) {
      log.warn(`${context.setId} ${context.type}: D&D Beyond material failed, baked one kept`, err);
    }
    records.add(context.setId);
  }
  const box = polyhedronApi()?._debug?.DiceBox?.instance;
  const isStale = (mesh) => records.has(mesh?.userData?.imported?.die?.setId);
  for (const play of box?.plays ?? []) for (const { mesh } of play.dice ?? []) if (isStale(mesh)) staleInPlay.add(mesh);
  const pool = box?.assets?.pool;
  if (!(pool instanceof Map)) return;
  for (const [key, meshes] of pool) {
    const stale = meshes.filter(isStale);
    if (!stale.length) continue;
    for (const m of stale) for (const part of m.userData.imported.parts ?? []) delete part.fading;
    pool.set(key, meshes.filter((m) => !stale.includes(m)));
  }
}

/**
 * Drops a die of a late-rebuilt set that was in a roll when the set was rebuilt, as Polyhedron
 * gives it back: dieRemove fires just before releaseMesh pools the mesh, and the pool hands out
 * its last mesh first, so a stale die put back would be the next one rolled.
 */
function dropStaleDie(mesh) {
  if (!staleInPlay.delete(mesh)) return;
  queueMicrotask(() => {
    const meshes = polyhedronApi()?._debug?.DiceBox?.instance?.assets?.pool?.get?.(mesh.userData.poolKey);
    const i = meshes?.indexOf(mesh) ?? -1;
    if (i !== -1) meshes.splice(i, 1);
  });
}

/**
 * Hooks Polyhedron's imported materials (call at init) and loads the given sets' materials
 * ahead. sets(): the chosen downloaded sets as { first, rest } (polyhedron.mjs: the sets in use
 * first), resolved later.
 */
export function startPolyhedronShaders(sets) {
  // After every module's init, when Polyhedron's API is there, and before its warm-up at ready.
  Hooks.once("setup", () => {
    polyhedronApi()?.loaders?.().then(({ GLTFLoader }) => gateModelLoads(GLTFLoader))
      .catch((err) => log.warn("Polyhedron's model loads not held for D&D Beyond sets", err));
  });
  const prefix = `${LIB_ID}-`;
  Hooks.on(HOOK, (material, context) => {
    if (!String(context?.setId).startsWith(prefix)) return;
    const setId = context.record?.meta?.setId ?? context.setId.slice(prefix.length);
    if (!prepared.has(setId)) {
      if (!late.has(setId)) {
        late.set(setId, []);
        if (!lateSeen.has(setId)) log.debug(`${setId}: Polyhedron built a die before the set was ready (rebuilt when it is)`);
        lateSeen.add(setId);
      }
      late.get(setId).push({ material, context });
      return;
    }
    try {
      if (!applyToPolyhedron(material, context, setId, shapeOf)) {
        log.debug(`${context.setId} ${context.type} ${material.name}: exported material kept (not built, not ready or not supported)`);
      }
    } catch (err) {
      log.warn(`${context.setId} ${context.type}: D&D Beyond material failed, baked one kept`, err);
    }
  });
  Hooks.on("polyhedron.dieRemove", dropStaleDie);
  const listing = sets();
  listed = listing.then(() => undefined, () => undefined);
  listing.then(({ first, rest }) => prepareSets(first, rest))
    .catch((err) => log.warn("D&D Beyond materials for Polyhedron not loaded", err));
}
