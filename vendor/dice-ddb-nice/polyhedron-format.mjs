// D&D Beyond dice as Polyhedron (polyhedron-3d-dice) imported dice: the pure half of the export.
// No three.js, no canvas, no Foundry: plain data in, plain data out, so it runs under vitest.
// The browser half (polyhedron.mjs) fetches, bakes and uploads.
//
// Polyhedron's importDice (0.4.3+) takes, per die, one model file (glTF/GLB), a face layout
// ({ up, value } in model space with node transforms applied), and with it a fit (the die's
// centre and inradius in that space) so it skips its own face search, which rounded, sculpted
// and caged DDB models fail. Per set: an impact sound family, physics, a version and meta. It
// runs its own physics and re-orients the model so the rolled value faces up; the model is only
// a skin.
//
// DDB's glTFs carry geometry only: the look lives in the manifest (Babylon PBR property names,
// manifest.mjs dieInfo) and a shader patch draws the numbers (material.mjs). So each die
// is re-written as a glTF with a real PBR material:
//   albedoColor x albedoTexture, with the numbers atlas    -> baked baseColorTexture (sRGB)
//   metallic/roughness scalars x metallicTexture/roughnessTexture, numbers matte
//                                                          -> baked metallicRoughnessTexture
//   bumpTexture                                            -> normalTexture (it is a normal map)
//   emissiveColor/Texture/Intensity                        -> emissive (+ KHR_materials_emissive_strength)
//   clear coat, sub-surface refraction, indexOfRefraction  -> KHR_materials_clearcoat/transmission/ior
// Skinned parts are baked at their rest pose (gltf-skin.mjs), so crit creatures that wait inside
// the die shrunk to nothing stay that way.
// Not in the file, drawn on every client instead (polyhedron-shader.mjs, polyhedron-effects.mjs):
// node graphs, custom shaders, glitter, marble, opacity textures, sibling models, animations,
// particles and DDB's trigger sounds. Lost (lostFeatures): DDB's collision sound files (Polyhedron
// synthesises impact sounds for the set's material family, see materialFamily) and result poses.

import { LIB_ID, STORE_ROOT } from "./config.mjs";
import { DIE_FACES } from "./derive/collider.mjs";
import { materialMode, wantsClearcoat, wantsTransmission, TUNING } from "./material.mjs";

// Bumped when the export changes, so sets exported by an older one are exported again. It is the
// record's version, and rides on the model URLs too (versionQuery) so browsers do not draw a
// cached copy of a model re-written at the same path.
export const EXPORT_VERSION = 7;
// Data folder the exported dice are uploaded to, one folder per DDB set id.
export const EXPORT_ROOT = `${STORE_ROOT}/polyhedron`;
export const exportDir = (setId) => `${EXPORT_ROOT}/${setId}`;
export const recordId = (setId) => `${LIB_ID}-${setId}`;
export const versionQuery = `?v=${EXPORT_VERSION}`;

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const EXPORTED_FILE = new RegExp(`(?:^|/)${escapeRegExp(EXPORT_ROOT)}/([^/?#]+)/`);
/** The DDB set id of a file this export wrote (a model URL Polyhedron loads), else null. */
export function exportedSetOf(url) {
  const m = String(url ?? "").match(EXPORTED_FILE);
  return m ? decodeURIComponent(m[1]) : null;
}

// Our record ids (recordId) inside any stored value, theme ids ("imported-<record id>") included.
const RECORD_ID = new RegExp(`${escapeRegExp(LIB_ID)}-(\\w+)`, "g");
const recordSets = (value) => [...(JSON.stringify(value ?? null) ?? "").matchAll(RECORD_ID)].map((m) => m[1]);

/**
 * Our sets that Polyhedron's stored dice choices name, most urgent first. first: the current
 * user's own dice (Polyhedron warms them as the world loads), or the world default when it is
 * forced or the user has none. then: every other user's (any of them may be rolled for, with
 * Polyhedron's owner dice), the world default, and actors' themes. Each a list of DDB set ids.
 * The stored values are searched for our record ids rather than read by their shape, so a change
 * to Polyhedron's format only loses the order. choices: { own, users, worldDefault, forced,
 * actors } as stored (user flag "dice", world settings "worldDefault" and "forceSet", actor flag
 * "theme").
 * @param {{ own?: unknown, users?: unknown[], worldDefault?: unknown, forced?: boolean,
 *   actors?: unknown[] }} [choices]
 * @returns {{ first: string[], then: string[] }}
 */
export function setsInUse({ own, users = [], worldDefault, forced = false, actors = [] } = {}) {
  const ownIds = recordSets(own);
  const defaultIds = recordSets(worldDefault);
  const first = [...new Set(forced || !ownIds.length ? defaultIds : ownIds)];
  const then = [...new Set([...users.flatMap(recordSets), ...defaultIds, ...actors.flatMap(recordSets)])]
    .filter((id) => !first.includes(id));
  return { first, then };
}

// Largest baked texture edge; DDB atlases are 1024 or 2048.
export const MAX_BAKE_SIZE = 2048;
// Painted numbers on the baked material: not metal, and rough (DDB draws them unlit, without
// specular; a rough dielectric is the closest lit equivalent).
const NUMBER_METALNESS = 0;
const NUMBER_ROUGHNESS = 0.9;

const LUMA = [0.2126, 0.7152, 0.0722];

/** sRGB-encoded channel (0..1) to linear. */
export const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** Linear channel (0..1) to sRGB-encoded. */
export const toSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const SRGB_TO_LINEAR = Float32Array.from({ length: 256 }, (_, i) => toLinear(i / 255));
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** "#rrggbb" as [r, g, b] in 0..1 (no colour space conversion), or null. */
export function hexChannels(hex) {
  const m = typeof hex === "string" ? (/^#?([0-9a-f]{6})$/i).exec(hex.trim()) : null;
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
}

/** v rotated by the inverse of the unit quaternion q ([x, y, z, w]). */
function unrotate(q, v) {
  const [x, y, z, w] = [-q[0], -q[1], -q[2], q[3]];
  // v + 2w(u x v) + 2u x (u x v), with u the conjugate's vector part.
  const t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])];
  return [
    v[0] + w * t[0] + (y * t[2] - z * t[1]),
    v[1] + w * t[1] + (z * t[0] - x * t[2]),
    v[2] + w * t[2] + (x * t[1] - y * t[0]),
  ];
}

const round6 = (x) => +x.toFixed(6);
const isQuat = (q) => Array.isArray(q) && q.length === 4 && q.every(Number.isFinite);
const isVec = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);

/**
 * Polyhedron's face layout for one die from its derived collider (derive/collider.mjs). The
 * collider's faceInfo normals are the template's, in the collider's space: the baked model turned
 * by meshRotation, then moved by meshOffset. Polyhedron works in the baked model's own space, so
 * they are turned back. A d4's value is shown on the corner cap opposite its face (the template's
 * caps sit at -normal), and Polyhedron reads a d4 from that top corner too, so its direction is
 * -normal. The tens die's faceInfo value is the d10 value (1..10) with the tens in its label
 * (10..100); Polyhedron counts the tens 0..90.
 */
export function faceLayout(die, collider) {
  const info = collider?.faceInfo;
  if (!Array.isArray(info) || !info.length) return null;
  const turn = isQuat(collider.meshRotation) ? collider.meshRotation : [0, 0, 0, 1];
  const faces = info
    .filter((f) => Number.isFinite(f?.value) && f.value > 0 && isVec(f.normal))
    .map((f) => ({
      up: unrotate(turn, f.normal).map((x) => round6(die === "d4" ? -x : x) + 0),
      value: die === "d100" ? Number(f.label ?? f.value * 10) % 100 : f.value,
    }));
  return faces.length ? faces : null;
}

/**
 * Polyhedron's fit for one die ({ centre, inradius } in the baked model space), or null. The
 * collider's solid is centred on its origin, which is -meshOffset turned back by meshRotation in
 * the model; its main faces all sit planeDistance from it (for a d4, the faces, not the caps).
 * Only for a derived, baked collider with one layout entry per face: anything else would give
 * Polyhedron a fit that does not match the model, and it then reads wrong values.
 */
export function dieFit(die, collider, faces) {
  const distance = collider?.stats?.planeDistance;
  if (!collider?.derived || !collider.baked || !Number.isFinite(distance) || distance <= 0) return null;
  if (!isVec(collider.meshOffset) || faces?.length !== DIE_FACES[die]) return null;
  const turn = isQuat(collider.meshRotation) ? collider.meshRotation : [0, 0, 0, 1];
  const centre = unrotate(turn, collider.meshOffset.map((x) => -x)).map((x) => round6(x) + 0);
  return { centre, inradius: distance };
}

/**
 * What a manifest material needs baked: { numbers, albedo, numberFill, metallic, roughness,
 * roughnessFromMetallicGreen, aoFromMetallicRed, textures, bakeBase, bakeMr }.
 * numbers: "texture" (a number atlas, DDB's tray style: unlit numberColor where the atlas covers
 * more than 0.1), "normal" (numbers only engraved in the normal map, tinted at half strength) or
 * "none". textures: URLs of the source images each bake reads. own: the model's own glTF
 * textures ({ albedo, mr } URLs), which stand in where the manifest gives none, as they do on Dice
 * So Nice's dice (the manifest material is applied over the glTF one).
 */
export function bakePlan(info, own = {}) {
  const p = info?.props ?? {};
  const t = info?.textures ?? {};
  const { numbers } = materialMode({ ...info, props: p, textures: t });
  // Babylon's albedo colour is used as a linear value; DDB's tray reads the atlas' numberColor as
  // sRGB but the normal-engraving tint as linear, as material.mjs does.
  const albedo = hexChannels(p.albedoColor) ?? [1, 1, 1];
  const fallback = numbers === "texture" ? [1, 1, 1] : [0, 0, 0];
  const numberHex = hexChannels(p.numberColor) ?? fallback;
  const numberFill = numbers === "texture" ? numberHex.map(toLinear) : numberHex;
  const textures = {
    albedo: t.albedoTexture ?? own.albedo ?? null,
    numbers: numbers === "texture" ? t.numberTexture : null,
    normal: numbers === "normal" ? t.bumpTexture : null,
    metallic: t.metallicTexture ?? own.mr ?? null,
    roughness: t.roughnessTexture ?? null,
  };
  // The glTF's own metallic-roughness texture carries roughness in green.
  const ownMr = !t.metallicTexture && !!own.mr;
  const roughnessFromMetallicGreen = !!(
    ((p.useRoughnessFromMetallicTextureGreen && t.metallicTexture) || ownMr) &&
    !t.roughnessTexture
  );
  const aoFromMetallicRed = !!(
    TUNING.aoFromMetallic &&
    p.useAmbientOcclusionFromMetallicTextureRed &&
    t.metallicTexture &&
    !t.ambientTexture
  );
  return {
    numbers,
    albedo,
    numberFill,
    metallic: p.metallic ?? 0,
    roughness: p.roughness ?? 0.5,
    roughnessFromMetallicGreen,
    aoFromMetallicRed,
    textures,
    // Only what the manifest changes is baked: a model texture alone stays as it is.
    bakeBase: !!(t.albedoTexture || textures.numbers || textures.normal),
    bakeMr: !!(textures.numbers || t.metallicTexture || t.roughnessTexture),
  };
}

/** Whether a number atlas is light glyphs on a dark ground (material.mjs darkBackground). */
export function darkAtlas(pixels) {
  if (!pixels?.length) return false;
  let sum = 0;
  let n = 0;
  // Every 16th texel is plenty to judge the ground.
  for (let i = 0; i < pixels.length; i += 64) {
    const a = pixels[i + 3] / 255;
    sum += ((LUMA[0] * pixels[i] + LUMA[1] * pixels[i + 1] + LUMA[2] * pixels[i + 2]) / 255) * a + (1 - a);
    n++;
  }
  return sum / n < 0.5;
}

/**
 * Bakes the base colour (sRGB RGBA) and, when the plan asks, the metallic-roughness texture (glTF
 * packing: R occlusion, G roughness, B metalness) at size x size. px holds each source the plan
 * names as RGBA bytes already drawn at that size (null when absent). Returns { base, mr }.
 */
export function bakePixels(plan, px, size) {
  const count = size * size;
  const base = plan.bakeBase ? new Uint8ClampedArray(count * 4) : null;
  const mr = plan.bakeMr ? new Uint8ClampedArray(count * 4) : null;
  const invert = plan.numbers === "texture" && darkAtlas(px.numbers);
  for (let k = 0; k < count; k++) {
    const i = k * 4;
    // Number coverage and colour (linear) at this texel.
    let mask = 0;
    let fill = plan.numberFill;
    if (plan.numbers === "texture" && px.numbers) {
      const r = px.numbers[i] / 255;
      const b = px.numbers[i + 2] / 255;
      // DDB's atlas: glyph = 1 - red, coverage = 1 - blue (light-on-dark atlases inverted).
      const glyph = invert ? r : 1 - r;
      const cover = invert ? b : 1 - b;
      if (cover > 0.1) {
        mask = 1;
        fill = plan.numberFill.map((c) => c * glyph);
      }
    } else if (plan.numbers === "normal" && px.normal) {
      const nx = (px.normal[i] / 255) * 2 - 1;
      const ny = (px.normal[i + 1] / 255) * 2 - 1;
      mask = TUNING.normalNumberTint * smoothstep(TUNING.normalMaskLow, TUNING.normalMaskHigh, Math.hypot(nx, ny));
    }
    if (base) {
      for (let c = 0; c < 3; c++) {
        const art = px.albedo ? SRGB_TO_LINEAR[px.albedo[i + c]] : 1;
        const body = plan.albedo[c] * art;
        base[i + c] = Math.round(toSrgb(clamp01(body + (fill[c] - body) * mask)) * 255);
      }
      base[i + 3] = 255;
    }
    if (mr) {
      const metalTex = px.metallic ? px.metallic[i + 2] / 255 : 1;
      let roughTex = 1;
      if (px.roughness) roughTex = px.roughness[i + 1] / 255;
      else if (plan.roughnessFromMetallicGreen && px.metallic) roughTex = px.metallic[i + 1] / 255;
      const numberMask = plan.numbers === "texture" ? mask : 0;
      const metal = plan.metallic * metalTex;
      const rough = plan.roughness * roughTex;
      mr[i] = plan.aoFromMetallicRed && px.metallic ? px.metallic[i] : 255;
      mr[i + 1] = Math.round(clamp01(rough + (NUMBER_ROUGHNESS - rough) * numberMask) * 255);
      mr[i + 2] = Math.round(clamp01(metal + (NUMBER_METALNESS - metal) * numberMask) * 255);
      mr[i + 3] = 255;
    }
  }
  return { base, mr };
}

// glTF texture slots each baked texture fills, as three's material slots (polyhedron-shader.mjs
// puts the model's own maps back in them before applying the manifest material).
export const BAKED_SLOTS = { base: ["map"], mr: ["metalnessMap", "roughnessMap"], occlusion: ["aoMap"] };

/**
 * The glTF material for one manifest material (with the images and textures it adds) from the
 * baked or source images, given as URIs relative to the exported file:
 * refs = { base, mr, normal, emissive, occlusion, clearcoat, clearcoatNormal, transmission }.
 * own: the model's glTF material it replaces (texture indices unchanged in the output); its
 * textures, emissive, alpha mode and sides stand where the manifest gives none, as on Dice So
 * Nice. Returns { material, images: [{ uri }], extensionsUsed } with texture indices counted
 * from firstTexture (one image and one texture per entry, in the same order). The material's
 * extras name the manifest material (ddbName) and the three slots holding baked textures
 * (ddbBaked).
 * @param {Record<string, any> | null} [own]
 */
export function gltfMaterial(info, plan, refs, firstTexture = 0, own = null) {
  const p = info?.props ?? {};
  const images = [];
  const texture = (uri, extra = {}) => {
    images.push({ uri });
    return { index: firstTexture + images.length - 1, ...extra };
  };
  const extensions = {};
  const pbr = {
    baseColorFactor: [...(plan.bakeBase ? [1, 1, 1] : plan.albedo), p.alpha ?? 1],
    metallicFactor: plan.bakeMr ? 1 : plan.metallic,
    roughnessFactor: plan.bakeMr ? 1 : plan.roughness,
  };
  const ownPbr = own?.pbrMetallicRoughness ?? {};
  const baked = [];
  if (refs.base) {
    pbr.baseColorTexture = texture(refs.base);
    baked.push(...BAKED_SLOTS.base);
  } else if (ownPbr.baseColorTexture) pbr.baseColorTexture = ownPbr.baseColorTexture;
  if (refs.mr) {
    pbr.metallicRoughnessTexture = texture(refs.mr);
    baked.push(...BAKED_SLOTS.mr);
  } else if (ownPbr.metallicRoughnessTexture) pbr.metallicRoughnessTexture = ownPbr.metallicRoughnessTexture;
  const name = own?.name ?? info?.name ?? "default";
  /** @type {Record<string, any>} glTF material: optional keys are added below */
  const material = { name, pbrMetallicRoughness: pbr };
  if (refs.normal) {
    const ns = Array.isArray(p.normalScale) ? p.normalScale[0] : 1;
    material.normalTexture = texture(refs.normal, ns === 1 ? {} : { scale: ns });
  } else if (own?.normalTexture) material.normalTexture = own.normalTexture;
  if (refs.occlusion) {
    const strength = refs.occlusion === refs.mr ? 2 : p.ambientTextureStrength ?? 1;
    material.occlusionTexture = texture(refs.occlusion, { strength });
    if (refs.occlusion === refs.mr) baked.push(...BAKED_SLOTS.occlusion);
  } else if (own?.occlusionTexture) material.occlusionTexture = own.occlusionTexture;
  // Babylon multiplies the emissive texture by emissiveColor, which defaults to black, and a
  // procedural emissive texture (a DDB shader) cannot be carried: both leave the die unlit.
  // Without a manifest colour the glTF's own emissive stands (as material.mjs leaves it).
  const emissive = !info?.procedural?.emissiveTexture && hexChannels(p.emissiveColor);
  if (emissive) {
    const intensity = p.emissiveIntensity ?? 1;
    material.emissiveFactor = emissive.map((c) => toLinear(c) * Math.min(1, intensity));
    if (intensity > 1) extensions.KHR_materials_emissive_strength = { emissiveStrength: intensity };
    if (refs.emissive) material.emissiveTexture = texture(refs.emissive);
    else if (own?.emissiveTexture) material.emissiveTexture = own.emissiveTexture;
  } else if (own?.emissiveFactor) {
    material.emissiveFactor = own.emissiveFactor;
    if (own.emissiveTexture) material.emissiveTexture = own.emissiveTexture;
  }
  if (wantsClearcoat(info)) {
    const coat = { clearcoatFactor: clamp01(p.clearCoat?.intensity ?? p.clearCoatIOR) };
    const r = p.clearCoat?.roughness ?? p.clearCoatRoughness;
    if (r !== undefined) coat.clearcoatRoughnessFactor = r;
    if (refs.clearcoat) coat.clearcoatTexture = texture(refs.clearcoat);
    if (refs.clearcoatNormal) coat.clearcoatNormalTexture = texture(refs.clearcoatNormal);
    extensions.KHR_materials_clearcoat = coat;
  }
  if (wantsTransmission(info)) {
    const tx = { transmissionFactor: clamp01(p.subSurface.refractionIntensity) };
    if (refs.transmission) tx.transmissionTexture = texture(refs.transmission);
    extensions.KHR_materials_transmission = tx;
  }
  const ior = p.subSurface?.volumeIndexOfRefraction ?? p.indexOfRefraction;
  if (Number.isFinite(ior)) extensions.KHR_materials_ior = { ior };
  if (p.backFaceCulling === false) material.doubleSided = true;
  else if (p.backFaceCulling !== true && own?.doubleSided) material.doubleSided = true;
  if ((p.alpha ?? 1) < 1) material.alphaMode = "BLEND";
  else if (own?.alphaMode && own.alphaMode !== "OPAQUE") {
    material.alphaMode = own.alphaMode;
    if (own.alphaCutoff !== undefined) material.alphaCutoff = own.alphaCutoff;
  }
  if (Object.keys(extensions).length) material.extensions = extensions;
  material.extras = { ddbName: info?.name ?? name, ddbBaked: baked };
  return { material, images, extensionsUsed: Object.keys(extensions) };
}

/**
 * Whether a manifest material is a plain one: drawn by the standard patch and built by the export
 * (not a node graph or custom shader).
 */
export function plainMaterial(info) {
  return !!info?.props && !info.node && !info.custom && !info.procEmissive && typeof info.nodeJson !== "string";
}

/**
 * What the export does with each of a die model's glTF materials, as Dice So Nice draws them
 * (manifest.mjs dieInfo, material.mjs): "drop" a material the manifest hides (its parts
 * go), "keep" one it does not list or draws with a node graph or custom shader (the model's own
 * look), "build" one it lists as a plain material (rebuilt from it, polyhedron-format.mjs
 * gltfMaterial). Primitives without a material take the manifest's default: an extra entry,
 * index json.materials.length, when any exist. Returns [{ role, name, manifest }].
 */
export function materialRoles(json, info) {
  const hidden = new Set(info?.hiddenMaterials ?? []);
  const role = (name) => {
    if (name && hidden.has(name)) return { role: "drop", name, manifest: null };
    const manifest = info?.materialFor?.(name) ?? null;
    return { role: plainMaterial(manifest) ? "build" : "keep", name, manifest };
  };
  const roles = (json.materials ?? []).map((m) => role(m?.name));
  const bare = (json.meshes ?? []).some((mesh) => (mesh.primitives ?? []).some((p) => p.material === undefined));
  if (bare) roles.push(role(undefined));
  return roles;
}

/**
 * A copy of a DDB die glTF with its materials as materialRoles says: built ones replaced by
 * entries[i].built (gltfMaterial, whose new textures were numbered from the model's texture
 * count, in entry order), kept ones left as they are, dropped ones removed with their primitives
 * (and meshes left with none). The model's own images, samplers and textures stay; the model's
 * own relative URIs are rewritten by relink(uri) to stay valid from where the copy is stored.
 * entries: per materialRoles entry, { role, built? }.
 */
export function withMaterials(json, entries, relink = (uri) => uri) {
  const out = structuredClone(json);
  const isRelative = (uri) => typeof uri === "string" && !uri.startsWith("data:");
  for (const b of out.buffers ?? []) if (isRelative(b.uri)) b.uri = relink(b.uri);
  for (const img of out.images ?? []) if (isRelative(img.uri)) img.uri = relink(img.uri);
  const firstImage = out.images?.length ?? 0;
  const sampler = out.samplers?.length ?? 0;
  const added = entries.flatMap((e) => e.built?.images ?? []);
  out.images = [...(out.images ?? []), ...added];
  if (added.length) out.samplers = [...(out.samplers ?? []), {}];
  out.textures = [...(out.textures ?? []), ...added.map((_, i) => ({ source: firstImage + i, sampler }))];

  // Old material index -> new one (null: dropped); the extra entry is for bare primitives.
  const bareIndex = json.materials?.length ?? 0;
  const materials = [];
  const remap = entries.map((e, i) => {
    if (e.role === "drop") return null;
    if (e.role === "build") materials.push(e.built.material);
    else if (i < bareIndex) materials.push(out.materials[i]);
    else return undefined; // bare primitives the manifest does not draw stay bare
    return materials.length - 1;
  });
  out.materials = materials;
  const keptMeshes = [];
  const meshIndex = (out.meshes ?? []).map((mesh) => {
    mesh.primitives = (mesh.primitives ?? []).filter((prim) => {
      const to = remap[prim.material ?? bareIndex];
      if (to === null) return false;
      if (to === undefined) delete prim.material;
      else prim.material = to;
      return true;
    });
    if (!mesh.primitives.length) return null;
    keptMeshes.push(mesh);
    return keptMeshes.length - 1;
  });
  out.meshes = keptMeshes;
  for (const node of out.nodes ?? []) {
    if (node.mesh === undefined) continue;
    if (meshIndex[node.mesh] === null) delete node.mesh;
    else node.mesh = meshIndex[node.mesh];
  }
  if (!out.materials.length) delete out.materials;
  const used = new Set([...(out.extensionsUsed ?? []), ...entries.flatMap((e) => e.built?.extensionsUsed ?? [])]);
  if (used.size) out.extensionsUsed = [...used];
  else delete out.extensionsUsed;
  // Model animations and skins would only move a model Polyhedron draws static.
  delete out.animations;
  return out;
}

const GLB_MAGIC = 0x46546c67;
const CHUNK_JSON = 0x4e4f534a;
const CHUNK_BIN = 0x004e4942;

/** A GLB's { json, bin } (bin an ArrayBuffer, or null). */
export function parseGlb(buffer) {
  const view = new DataView(buffer);
  if (view.getUint32(0, true) !== GLB_MAGIC) throw new Error("not a GLB");
  let json = null;
  let bin = null;
  for (let at = 12; at + 8 <= view.byteLength;) {
    const length = view.getUint32(at, true);
    const type = view.getUint32(at + 4, true);
    const body = buffer.slice(at + 8, at + 8 + length);
    if (type === CHUNK_JSON) json = JSON.parse(new TextDecoder().decode(body));
    else if (type === CHUNK_BIN && !bin) bin = body;
    at += 8 + length;
  }
  if (!json) throw new Error("GLB without a JSON chunk");
  return { json, bin };
}

/**
 * A GLB of json and an optional binary chunk.
 * @param {object} json
 * @param {ArrayBuffer | null} [bin]
 * @returns {ArrayBuffer}
 */
export function writeGlb(json, bin = null) {
  const pad = (n) => (4 - (n % 4)) % 4;
  const text = new TextEncoder().encode(JSON.stringify(json));
  const jsonLength = text.length + pad(text.length);
  const binLength = bin ? bin.byteLength + pad(bin.byteLength) : 0;
  const total = 12 + 8 + jsonLength + (bin ? 8 + binLength : 0);
  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);
  view.setUint32(0, GLB_MAGIC, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, total, true);
  view.setUint32(12, jsonLength, true);
  view.setUint32(16, CHUNK_JSON, true);
  out.set(text, 20);
  out.fill(0x20, 20 + text.length, 20 + jsonLength);
  if (bin) {
    const at = 20 + jsonLength;
    view.setUint32(at, binLength, true);
    view.setUint32(at + 4, CHUNK_BIN, true);
    out.set(new Uint8Array(bin), at + 8);
  }
  return out.buffer;
}

/**
 * The path from folder fromDir to file to, both Data-relative ("ddb-dice/polyhedron/00802" and
 * "ddb-dice/bundles/blacksmith/copper/images/d20normal.jpg" give "../../bundles/...").
 */
export function relativePath(fromDir, to) {
  const from = fromDir.split("/").filter(Boolean);
  const target = to.split("/").filter(Boolean);
  let shared = 0;
  while (shared < from.length && shared < target.length - 1 && from[shared] === target[shared]) shared++;
  return [...Array(from.length - shared).fill(".."), ...target.slice(shared)].join("/");
}

// Physics per material family, from Polyhedron's own archetypes of that family (enamel metal,
// glass gems, resin plastic). Polyhedron clamps relMass 0.55-5.6, friction 0.22-0.45 and
// restitution 0.38-0.55.
export const FAMILY_PHYSICS = {
  metal: { relMass: 5.6, restitution: 0.4, friction: 0.27 },
  glass: { relMass: 2.25, restitution: 0.5, friction: 0.25 },
  plastic: { relMass: 0.97, restitution: 0.5, friction: 0.32 },
};

/**
 * The set's material family ("metal", "glass" or "plastic", Polyhedron's sound family names), by
 * its d20 (or first die) material; it picks the impact sounds and FAMILY_PHYSICS.
 */
export function materialFamily(info) {
  const p = info?.props ?? {};
  // Glass first: DDB gives many ice and crystal sets a metallic sheen (Glacial is 0.5 metallic).
  if (wantsTransmission(info) || (p.alpha ?? 1) < 0.97 || p.refractionTexture !== undefined) return "glass";
  if ((p.metallic ?? 0) >= 0.5) return "metal";
  return "plastic";
}

// A die info list's entries ({ trigger }, or { choices: [[...]] } for random picks) on any of triggers.
const onTrigger = (list, triggers) =>
  (list ?? []).flatMap((a) => (a.choices ? a.choices.flat() : [a])).some((a) => triggers.includes(a.trigger));

// Whether a die's DDB effects (its sibling models' included) do anything on one of triggers.
const ownShow = (info, triggers) =>
  !!info &&
  [info, ...(info.siblings ?? [])].some(
    (i) => onTrigger(i.animations, triggers) || onTrigger(i.particles, triggers) || onTrigger(i.sounds, triggers),
  );

/**
 * The record's critFx for a die whose DDB effects make their own crit (maxRoll) or fumble
 * (minRoll) show: Polyhedron skips its show of that kind (custom), so the two do not play over
 * each other, and keeps its own for the other; polyhedron-effects.mjs plays DDB's on dieStop.
 * "custom" for both, { crit } or { fumble } for one, null for neither.
 */
export function critFxFor(info) {
  const crit = ownShow(info, ["maxRoll"]);
  const fumble = ownShow(info, ["minRoll"]);
  if (crit && fumble) return "custom";
  if (crit) return { crit: "custom" };
  if (fumble) return { fumble: "custom" };
  return null;
}

/**
 * DDB features of a die that Polyhedron does not draw, for the report. Plain materials (numbers,
 * marble, glitter, opacity textures) are drawn by polyhedron-shader.mjs, and the trigger sounds,
 * material animations, particles and sibling models played by polyhedron-effects.mjs (removal
 * ones before Polyhedron's fade). The shader materials (node graphs, custom and procedural
 * emissive shaders) are drawn by the hook too.
 */
export function lostFeatures(info) {
  if (!info) return [];
  const lost = [];
  // A procedural emissive texture runs as a shader; other procedural textures are not drawn.
  if (Object.keys(info.procedural ?? {}).some((k) => k !== "emissiveTexture")) lost.push("procedural textures");
  // The model's own clips play (die-clips.mjs); Dice of Vecna's per-value poses do not.
  if (info.resultClips?.size) lost.push("result poses");
  if (info.collisionSounds?.length) lost.push("collision sounds");
  return lost;
}
