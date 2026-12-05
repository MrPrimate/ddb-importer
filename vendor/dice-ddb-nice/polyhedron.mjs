// D&D Beyond dice in Polyhedron (polyhedron-3d-dice): the browser half of the export (the pure
// half, and what is and is not carried over, is in polyhedron-format.mjs).
//
// Nothing runs on its own: the dice picker (picker/) sends a set the GM downloads as soon as it is
// stored, and the GM sends the chosen sets from its Polyhedron bar, or a macro calls
// api.polyhedron.sync. Every chosen DDB set (the picker's enabledSets, as for Dice So
// Nice) that Polyhedron does not have from this export version is exported: each die's model is
// re-written with a baked PBR material into ddb-dice/polyhedron/<set id>/, and the set is handed
// to Polyhedron's importDice with DDB's face layout and fit. Sets no longer chosen are removed from
// Polyhedron. Works with or without Dice So Nice: it uses neither DSN nor three.js.

import {
  LIB_ID, POLYHEDRON_ID, MIN_POLYHEDRON, polyhedronActive, polyhedronOutdated, polyhedronApi,
} from "./config.mjs";
import { DIE_TYPES, listRegistrySets, fetchColliders } from "./sets.mjs";
import { loadManifest } from "./manifest.mjs";
import { getEnabledSets } from "./settings.mjs";
import { uploadFile } from "./picker/sources.mjs";
import { startPolyhedronShaders, prepareSet, shaderStatus } from "./polyhedron-shader.mjs";
import { startPolyhedronEffects, forgetModelFrames } from "./polyhedron-effects.mjs";
import {
  EXPORT_VERSION,
  MAX_BAKE_SIZE,
  exportDir,
  recordId,
  versionQuery,
  faceLayout,
  dieFit,
  bakePlan,
  bakePixels,
  gltfMaterial,
  withMaterials,
  materialRoles,
  parseGlb,
  writeGlb,
  relativePath,
  materialFamily,
  FAMILY_PHYSICS,
  lostFeatures,
  critFxFor,
  setsInUse,
} from "./polyhedron-format.mjs";
import { bakeSkins } from "./gltf-skin.mjs";
import { log } from "./log.mjs";

/**
 * Adds api.polyhedron ({ plan, sync, exportSet, status }) when Polyhedron is active, and draws our
 * imported dice with D&D Beyond's materials (polyhedron-shader.mjs) and effects
 * (polyhedron-effects.mjs). Call at init.
 */
export function startPolyhedron(api) {
  if (polyhedronOutdated()) {
    const version = game.modules.get(POLYHEDRON_ID)?.version;
    log.warn(`Polyhedron ${version} is older than ${MIN_POLYHEDRON}: D&D Beyond dice are not sent to it`);
    Hooks.once("ready", () => {
      if (game.user.isGM) {
        ui.notifications.warn(
          `D&D Beyond dice need Polyhedron ${MIN_POLYHEDRON} or later (this world has ${version}). Update Polyhedron to use them there.`,
        );
      }
    });
    return;
  }
  if (!polyhedronActive()) return;
  startPolyhedronShaders(async () => {
    const enabled = getEnabledSets();
    return inUseFirst((await listSets()).filter((s) => !enabled || enabled.includes(s.id)));
  });
  startPolyhedronEffects();
  // Sets another GM sends mid-session reach every client through Polyhedron's world setting.
  const refresh = (setting) => {
    if (setting?.key !== `${POLYHEDRON_ID}.importedDice`) return;
    const records = (polyhedronApi()?.importedDice?.() ?? []).filter((r) => r.source === LIB_ID);
    for (const r of records) forgetModelFrames(r.id);
    const ours = new Set(records.map((r) => r.meta?.setId));
    // prepareSet logs its own failures; a failed listing leaves the dice as they were
    listSets().then((sets) => sets.filter((s) => ours.has(s.id)).forEach(prepareSet)).catch(() => undefined);
  };
  Hooks.on("createSetting", refresh);
  Hooks.on("updateSetting", refresh);
  api.polyhedron = {
    plan: (options) => planPolyhedron(polyhedronApi(), options),
    sync: (options) => syncPolyhedron(polyhedronApi(), options),
    exportSet: (setId) => listSets().then((sets) => {
      const set = sets.find((s) => s.id === setId);
      if (!set) throw new Error(`no downloaded D&D Beyond set ${setId}`);
      return exportSet(set);
    }),
    // Which sets' materials are loaded, loading, queued, or were needed before they were ready.
    status: () => shaderStatus(),
  };
}

/**
 * Polyhedron's stored dice choices (setsInUse), read from the world's data as loaded: its
 * settings may not be registered yet when this runs.
 */
function storedDiceChoices() {
  const data = game.data ?? {};
  const flag = (doc, key) => doc?.flags?.[POLYHEDRON_ID]?.[key];
  const setting = (key) => data.settings?.find((s) => s.key === `${POLYHEDRON_ID}.${key}`)?.value;
  const users = data.users ?? [];
  const me = users.find((u) => u._id === game.userId);
  const forced = setting("forceSet");
  return {
    own: flag(me, "dice"),
    users: users.filter((u) => u !== me).map((u) => flag(u, "dice")),
    worldDefault: setting("worldDefault"),
    forced: forced === true || forced === "true",
    actors: (data.actors ?? []).map((a) => flag(a, "theme")),
  };
}

/** The chosen sets as { first, rest }: the ones in use first, in order (setsInUse), then the rest. */
function inUseFirst(chosen) {
  const { first, then } = setsInUse(storedDiceChoices());
  const byId = new Map(chosen.map((s) => [s.id, s]));
  const pick = (ids) => ids.map((id) => byId.get(id)).filter(Boolean);
  const named = new Set([...first, ...then]);
  return { first: pick(first), rest: [...pick(then), ...chosen.filter((s) => !named.has(s.id))] };
}

/** Every set in the host's roots' registries, read afresh (the picker may have added some). */
const listSets = () => listRegistrySets({ cache: "no-store" });

/** Whether a Polyhedron record came from this export version. */
const current = (record) => record?.version === String(EXPORT_VERSION);

/**
 * What a sync would do: { chosen (downloaded sets that are chosen), current (set ids Polyhedron
 * has from this export version), todo (sets to export), remove (Polyhedron record ids no longer
 * chosen) }, or null without Polyhedron. options: force (export every chosen set again), ids
 * (only these set ids; nothing is removed).
 */
export async function planPolyhedron(poly, { force = false, ids = null } = {}) {
  if (!poly?.importedDice) return null;
  const sets = await listSets();
  const enabled = getEnabledSets();
  const chosen = sets.filter((s) => (!enabled || enabled.includes(s.id)) && (!ids || ids.includes(s.id)));
  const chosenIds = new Set(chosen.map((s) => recordId(s.id)));
  const existing = new Map(poly.importedDice().filter((r) => r.source === LIB_ID).map((r) => [r.id, r]));
  const currentIds = new Set(chosen.filter((s) => current(existing.get(recordId(s.id)))).map((s) => s.id));
  return {
    chosen,
    current: currentIds,
    todo: chosen.filter((s) => force || !currentIds.has(s.id)),
    remove: ids ? [] : [...existing.keys()].filter((id) => !chosenIds.has(id)),
  };
}

/**
 * Brings Polyhedron's imported dice in line with the chosen DDB sets: exports and imports the
 * missing or outdated ones and removes those no longer chosen. GM only. options: as planPolyhedron,
 * plus onProgress(done, total, set) before each set and once at the end. Resolves to { imported,
 * removed, failed, lost } (lost: set id -> die -> features not carried over), or null.
 */
export async function syncPolyhedron(poly, { force = false, ids = null, onProgress = null } = {}) {
  if (!poly?.importDice || !game.user.isGM) return null;
  const { todo, remove } = await planPolyhedron(poly, { force, ids });
  const result = { imported: [], removed: [], failed: {}, lost: {} };
  for (const id of remove) {
    await poly.removeDice(id);
    result.removed.push(id);
  }
  for (const [n, set] of todo.entries()) {
    onProgress?.(n, todo.length, set);
    try {
      const { record, lost } = await exportSet(set);
      // Its materials are ready before Polyhedron loads the new models.
      await prepareSet(set);
      await poly.importDice(record);
      forgetModelFrames(record.id);
      result.imported.push(set.id);
      if (Object.keys(lost).length) result.lost[set.id] = lost;
    } catch (err) {
      result.failed[set.id] = err.message;
      log.error(`Polyhedron export of ${set.name ?? set.id} failed`, err);
    }
  }
  onProgress?.(todo.length, todo.length, null);
  const failed = Object.keys(result.failed).length;
  const parts = [`${result.imported.length} set(s) sent to Polyhedron`];
  if (result.removed.length) parts.push(`${result.removed.length} removed`);
  if (failed) parts.push(`${failed} failed (see console)`);
  const message = `D&D Beyond dice: ${parts.join(", ")}`;
  if (failed) ui.notifications.warn(message);
  else ui.notifications.info(message);
  if (Object.keys(result.lost).length) log.info("not carried over to Polyhedron (per set and die)", result.lost);
  return result;
}

/**
 * Exports one set: every die with a model and a derived collider is written to the set's export
 * folder. Resolves to { record (for Polyhedron's importDice), lost (die -> features dropped) }.
 */
export async function exportSet(set) {
  const { dieInfo, setName } = await loadManifest(set.path, set.manifest, set.id, set.bundles);
  const colliders = await fetchColliders(set);
  if (!colliders?.dice) throw new Error(`no colliders for ${set.id}`);
  const dir = exportDir(set.id);
  const dice = {};
  const lost = {};
  let soundInfo = null;
  for (const die of DIE_TYPES) {
    const info = dieInfo(die);
    const faces = faceLayout(die, colliders.dice[die]);
    if (!info || !faces) continue;
    const file = await exportDie(die, info, dir);
    const fit = dieFit(die, colliders.dice[die], faces);
    // The d20 is the only die Polyhedron gives crit and fumble shows.
    const critFx = die === "d20" ? critFxFor(info) : null;
    dice[die] = { model: `${file}${versionQuery}`, faces, ...(fit ? { fit } : {}), ...(critFx ? { critFx } : {}) };
    const dropped = lostFeatures(info);
    if (dropped.length) lost[die] = dropped;
    if (die === "d20" || !soundInfo) soundInfo = info;
  }
  if (!Object.keys(dice).length) throw new Error(`no die of ${set.id} could be exported`);
  const family = materialFamily(soundInfo);
  // No base theme: Polyhedron picks the closest by colour, for any die that falls back to its own.
  const record = {
    id: recordId(set.id), name: set.name ?? setName ?? set.id, source: LIB_ID,
    version: String(EXPORT_VERSION), meta: { exporter: LIB_ID, setId: set.id },
    sound: family, physics: FAMILY_PHYSICS[family], dice,
  };
  return { record, lost };
}

// The Data-relative path of a URL this Foundry serves ("ddb-dice/bundles/..."), route prefix off.
function dataPath(href) {
  const root = new URL(foundry.utils.getRoute("/"), window.location.origin).pathname;
  const path = decodeURIComponent(new URL(href, window.location.href).pathname);
  return path.startsWith(root) ? path.slice(root.length) : path.replace(/^\//, "");
}

/**
 * Writes one die (baked textures, then the model) into dir; resolves to the model's path. Each
 * glTF material the manifest lists as a plain material is rebuilt (polyhedron-format.mjs
 * materialRoles), over the model's own textures where the manifest gives none.
 */
async function exportDie(die, info, dir) {
  const res = await fetch(info.modelUrl);
  if (!res.ok) throw new Error(`model ${res.status} for ${die}`);
  const bytes = await res.arrayBuffer();
  const glb = new DataView(bytes).getUint32(0, true) === 0x46546c67;
  const model = glb ? parseGlb(bytes) : { json: JSON.parse(new TextDecoder().decode(bytes)), bin: null };
  if (model.json.skins?.length) {
    // A model the bake cannot read is still exported, its skinned parts at Polyhedron's own sizing.
    await bakeModelSkins(model, info.modelUrl)
      .catch((err) => log.warn(`${die}: skinned parts not baked, they may show at the wrong size`, err));
  }

  // URLs of the model's own images, for baking over them (a GLB's live in its binary chunk).
  const objectUrls = [];
  const imageUrl = (textureIndex) => {
    const image = model.json.images?.[model.json.textures?.[textureIndex]?.source];
    if (!image) return null;
    if (image.uri) return new URL(image.uri, info.modelUrl).href;
    const view = model.json.bufferViews?.[image.bufferView];
    if (!view || !model.bin) return null;
    const start = view.byteOffset ?? 0;
    const url = URL.createObjectURL(
      new Blob([model.bin.slice(start, start + view.byteLength)], { type: image.mimeType ?? "image/png" }),
    );
    objectUrls.push(url);
    return url;
  };
  const rel = (href) => (href ? relativePath(dir, dataPath(href)) : null);
  const roles = materialRoles(model.json, info);
  const own = (i) => model.json.materials?.[i] ?? null;
  const entries = [];
  let nextTexture = model.json.textures?.length ?? 0;
  try {
    for (const [i, { role, manifest }] of roles.entries()) {
      if (role !== "build") {
        entries.push({ role });
        continue;
      }
      const ownPbr = own(i)?.pbrMetallicRoughness ?? {};
      const plan = bakePlan(manifest, {
        albedo: imageUrl(ownPbr.baseColorTexture?.index),
        mr: imageUrl(ownPbr.metallicRoughnessTexture?.index),
      });
      const baked = await bakeTextures(plan);
      const tag = roles.length > 1 ? `${die}-${i}` : die;
      const refs = {};
      if (baked.base) {
        await uploadFile(`${dir}/${tag}-color.jpg`, baked.base);
        refs.base = `${tag}-color.jpg`;
      }
      if (baked.mr) {
        await uploadFile(`${dir}/${tag}-orm.jpg`, baked.mr);
        refs.mr = `${tag}-orm.jpg`;
      }
      const t = manifest.textures;
      refs.normal = rel(t.bumpTexture);
      refs.emissive = rel(t.emissiveTexture);
      refs.occlusion = t.ambientTexture ? rel(t.ambientTexture) : plan.aoFromMetallicRed && refs.mr ? refs.mr : null;
      refs.clearcoat = rel(t.clearCoatTexture);
      refs.clearcoatNormal = rel(t.clearCoatBumpTexture);
      refs.transmission = rel(t.subSurfaceRefractionTexture ?? t.refractionTexture);
      const built = gltfMaterial(manifest, plan, refs, nextTexture, own(i));
      nextTexture += built.images.length;
      entries.push({ role, built });
    }
  } finally {
    for (const url of objectUrls) URL.revokeObjectURL(url);
  }

  const relink = (uri) => relativePath(dir, dataPath(new URL(uri, info.modelUrl).href));
  const json = withMaterials(model.json, entries, relink);
  json.asset = { ...json.asset, generator: `${LIB_ID} Polyhedron export ${EXPORT_VERSION}` };
  const name = `${die}.${model.bin ? "glb" : "gltf"}`;
  const blob = model.bin
    ? new Blob([writeGlb(json, model.bin)], { type: "model/gltf-binary" })
    : new Blob([JSON.stringify(json)], { type: "model/gltf+json" });
  await uploadFile(`${dir}/${name}`, blob);
  return `${dir}/${name}`;
}

/**
 * Bakes the model's skins at their rest pose (gltf-skin.mjs), in place. A .gltf keeps its
 * geometry in an external buffer: that is read in and becomes the model's binary chunk, so the
 * die is written as a GLB.
 */
async function bakeModelSkins(model, modelUrl) {
  if (!model.bin) {
    const [buffer, ...rest] = model.json.buffers ?? [];
    if (!buffer?.uri || rest.length) return;
    const res = await fetch(new URL(buffer.uri, modelUrl));
    if (!res.ok) throw new Error(`model buffer ${res.status}`);
    const bin = await res.arrayBuffer();
    const json = { ...model.json, buffers: [{ byteLength: bin.byteLength }] };
    const baked = bakeSkins(json, bin);
    if (baked.baked) Object.assign(model, { json: baked.json, bin: baked.bin });
    return;
  }
  const baked = bakeSkins(model.json, model.bin);
  if (baked.baked) Object.assign(model, { json: baked.json, bin: baked.bin });
}

/** Loads an image (same origin, so its pixels can be read). */
async function loadImage(url) {
  const image = new Image();
  image.decoding = "async";
  image.src = url;
  await image.decode();
  return image;
}

/** RGBA bytes of an image drawn at size x size. */
function pixelsOf(image, size) {
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, size, size);
  return ctx.getImageData(0, 0, size, size).data;
}

/** RGBA bytes as a JPEG blob. */
async function encode(pixels, size) {
  const canvas = new OffscreenCanvas(size, size);
  canvas.getContext("2d").putImageData(new ImageData(pixels, size, size), 0, 0);
  return canvas.convertToBlob({ type: "image/jpeg", quality: 0.92 });
}

/** The plan's baked base colour and metallic-roughness textures as JPEG blobs (or null). */
async function bakeTextures(plan) {
  if (!plan.bakeBase && !plan.bakeMr) return { base: null, mr: null };
  const sources = Object.entries(plan.textures).filter(([, url]) => url);
  // A source that does not decode (a compressed GLB texture) is left out of the bake.
  const loaded = await Promise.all(sources.map(async ([key, url]) => [key, await loadImage(url).catch(() => null)]));
  const images = Object.fromEntries(loaded.filter(([, img]) => img));
  const widest = Math.max(256, ...Object.values(images).map((img) => img.naturalWidth));
  const size = Math.min(MAX_BAKE_SIZE, widest);
  const px = Object.fromEntries(Object.entries(images).map(([key, img]) => [key, pixelsOf(img, size)]));
  const { base, mr } = bakePixels(plan, px, size);
  return { base: base && (await encode(base, size)), mr: mr && (await encode(mr, size)) };
}
