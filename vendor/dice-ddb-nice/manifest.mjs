// Loads a cached DDB dice manifest and resolves its paths against the set folder.

import { restClip } from "./derive/collider.mjs";
import { overridesUrls } from "./config.mjs";
import { DIE_TYPES } from "./sets.mjs";
import { compileNodeMaterial } from "./node-material.mjs";
import { compileCustomShader } from "./custom-shader.mjs";
import { log } from "./log.mjs";

// DDB's three.js tray merges per-set overrides into manifests (material fixes for three.js, e.g.
// Raw Amethyst's colour, the Blacksmith pack's roughness) and into animation groups. Extracted by
// the prototype's tools into its dev cache, or by ddb-proxy and stored with the
// downloaded sets (picker/sources.mjs); first found is used. Without one, manifests are used
// as they are.
let overridesPromise = null;
const trayOverrides = () => (overridesPromise ??= (async () => {
  const urls = overridesUrls();
  for (const url of urls) {
    const data = await fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (data?.sets) return data;
  }
  log.warn(`DDB tray overrides not found (${urls.join(", ")}): manifests used as they are`);
  return null;
})());

/** lodash's merge: plain objects and arrays merged by key and index, undefined sources skipped. */
export function deepMerge(target, ...sources) {
  const plain = (v) => v !== null && typeof v === "object";
  for (const src of sources) {
    if (!plain(src)) continue;
    for (const [k, v] of Object.entries(src)) {
      if (v === undefined) continue;
      if (plain(v)) target[k] = deepMerge(plain(target[k]) ? target[k] : Array.isArray(v) ? [] : {}, v);
      else target[k] = v;
    }
  }
  return target;
}

/**
 * Loads one set's manifest (with DDB's tray overrides for its id merged in) from
 * <bundles>/<setPath>/<file>, and returns { setName, manifest, base, resolve, dieInfo(die) }.
 * @param {string} setPath the set's folder under bundles
 * @param {string} [file] the manifest file name
 * @param {string | null} [setId] DDB's set id (for the tray overrides), or null for none
 * @param {string} [bundles] the URL folder the set folders are under (a root's `bundles`)
 */
export async function loadManifest(setPath, file = "manifest.json", setId = null, bundles = "") {
  const base = new URL(`${bundles}/${setPath}/`, window.location.href);
  const res = await fetch(new URL(file, base));
  if (!res.ok) throw new Error(`manifest ${res.status} for ${setPath} (download the set again)`);
  const overrides = setId ? await trayOverrides() : null;
  const manifest = deepMerge({}, await res.json(), overrides?.sets?.[setId]);
  const resources = manifest.resources ?? {};
  const resolve = (rel) => new URL(rel, base).href;

  // Every die node and the sibling model nodes its dice show (siblings.mjs).
  const nodeNames = [
    ...new Set(DIE_TYPES.flatMap((d) => (manifest[d] ? [d, ...(manifest[d].siblingNodes ?? [])] : []))),
  ];
  const materials = nodeNames.flatMap((n) => Object.values(manifest[n]?.materials ?? {}));
  // Fetched up front so dieInfo stays synchronous: custom shader sources (adapted to three per
  // material in dieInfo) and node graphs (compiled here).
  const [shaderSources, nodes] = await Promise.all([
    fetchShaderSources(materials, resources, resolve),
    fetchNodeMaterials(materials, resolve),
  ]);
  // The loaded set's state, shared by the functions below.
  const ctx = {
    setPath,
    manifest,
    resources,
    resolve,
    shaderSources,
    nodes,
    groupOverrides: overrides?.animationGroups?.[setId] ?? {},
  };
  return { setName: manifest.setName, manifest, base: base.href, resolve, dieInfo: (die) => dieInfo(ctx, die) };
}

/**
 * DDB custom shader materials (`shader`): fragment sources fetched up front, name -> source.
 * Procedural texture resources ({ shader, uniforms }) name a pixel shader the same way.
 */
async function fetchShaderSources(materials, resources, resolve) {
  const shaderSources = new Map();
  const shaderRefs = new Set();
  for (const m of materials) if (typeof m?.shader === "string") shaderRefs.add(m.shader);
  for (const t of Object.values(resources.textures ?? {})) if (typeof t?.shader === "string") shaderRefs.add(t.shader);
  await Promise.all([...shaderRefs].map(async (name) => {
    const src = resources.shaders?.[name]?.fragmentShader ?? resources.shaders?.[name]?.pixelShader;
    if (!src) return;
    try {
      const r = await fetch(resolve(src));
      if (!r.ok) throw new Error(`${r.status}`);
      shaderSources.set(name, await r.text());
    } catch (err) {
      log.warn(`shader ${name} (download the set again)`, err);
    }
  }));
  return shaderSources;
}

/** Babylon node materials (nodeJson), fetched and compiled: url -> compiled graph, or null when it cannot run. */
async function fetchNodeMaterials(materials, resolve) {
  const nodes = new Map();
  const nodeRefs = new Set();
  for (const m of materials) if (typeof m?.nodeJson === "string") nodeRefs.add(m.nodeJson);
  await Promise.all([...nodeRefs].map(async (rel) => {
    try {
      const r = await fetch(resolve(rel));
      if (!r.ok) throw new Error(`${r.status}`);
      const node = compileNodeMaterial(await r.json());
      if (node.unsupported.length) log.debug(`node material ${rel} not run: ${node.unsupported.join(", ")}`);
      nodes.set(rel, node.unsupported.length ? null : node);
    } catch (err) {
      log.warn(`node material ${rel} (download the set again)`, err);
    }
  }));
  return nodes;
}

/**
 * A fetched custom shader adapted to three: { code, uniforms } with each uniform's manifest value
 * resolved (texture URLs added to `textures` under <prefix>_<name>), or null.
 */
function shaderWithValues(ctx, name, given, prefix, textures) {
  const { resources, resolve, shaderSources } = ctx;
  if (!shaderSources.has(name)) return null;
  const compiled = compileCustomShader(shaderSources.get(name), prefix);
  if (compiled.error) {
    log.debug(`shader ${name} not run: ${compiled.error}`);
    return null;
  }
  return {
    code: compiled.code,
    uniforms: compiled.uniforms.map((u) => {
      const g = given?.[u.name];
      let value = g?.value ?? null;
      if (g?.type === "texture") {
        const res = resources.textures?.[g.value];
        value = typeof res === "string" ? resolve(res) : null;
        if (value) textures[u.glslName] = value;
      }
      return { ...u, value };
    }),
  };
}

/**
 * DDB custom shader materials ({ shader, uniforms }, Archmage's Favor) run when their source can be
 * adapted (shaderWithValues); as a fallback, and for the plain properties, their uniforms are
 * mapped by role onto ordinary properties: a number atlas (textureNum, numTex) becomes the
 * numberTexture, a mask (circle, ring, radial) the opacityTexture, the first colour the albedo,
 * the last colour the number colour when there is an atlas, else the emissive.
 */
function shaderProps(material) {
  if (!material?.shader || !material.uniforms) return {};
  const out = {};
  const colors = [];
  for (const [key, u] of Object.entries(material.uniforms)) {
    if (u?.type === "texture" && typeof u.value === "string") {
      if ((/num/i).test(key)) out.numberTexture = u.value;
      else if ((/circle|ring|radial|mask|alpha/i).test(key)) out.opacityTexture ??= u.value;
    } else if (u?.type === "color" && typeof u.value === "string") colors.push(u.value);
  }
  if (colors.length) out.albedoColor = colors[0];
  if (colors.length > 1) out[out.numberTexture ? "numberColor" : "emissiveColor"] = colors.at(-1);
  if (!out.numberTexture && colors.length === 1) out.emissiveColor = colors[0];
  return out;
}

/**
 * One manifest material: its properties with texture keys turned into URLs. Some texture resources
 * are not files but DDB shader descriptions ({ shader, uniforms }, Rime's procedural ice): those
 * are listed in `procedural`, and a number atlas among their uniforms (numTex) stands in as the
 * numberTexture so the numbers still show.
 */
function materialInfo(ctx, die, name, material) {
  const { setPath, resources, resolve, nodes } = ctx;
  const props = { ...shaderProps(material), ...(material?.properties ?? {}) };
  const textures = {}, procedural = {};
  for (const [key, value] of Object.entries(props)) {
    if (!key.endsWith("Texture") || typeof value !== "string") continue;
    const res = resources.textures?.[value];
    if (typeof res === "string") textures[key] = resolve(res);
    else if (res && typeof res === "object") procedural[key] = res;
  }
  // Sub-surface textures are nested (subSurface.refractionTexture, .thicknessTexture).
  for (const [key, value] of Object.entries(props.subSurface ?? {})) {
    if (!key.endsWith("Texture") || typeof value !== "string") continue;
    const res = resources.textures?.[value];
    if (typeof res === "string") textures[`subSurface${key[0].toUpperCase()}${key.slice(1)}`] = resolve(res);
  }
  // ...and the clear coat block's bump texture (clearCoat.bumpTexture, as DDB's tray reads it).
  const coatBump = resources.textures?.[props.clearCoat?.bumpTexture];
  if (typeof coatBump === "string" && !textures.clearCoatBumpTexture) textures.clearCoatBumpTexture = resolve(coatBump);
  // A procedural emissive texture whose pixel shader runs (Rime: only the rolled number thaws
  // and glows) is computed in the die's shader; otherwise its number atlas is drawn plainly.
  const procEmissive = procedural.emissiveTexture
    ? shaderWithValues(ctx, procedural.emissiveTexture.shader, procedural.emissiveTexture.uniforms, "ddbPE", textures)
    : null;
  for (const res of Object.values(procedural)) {
    const num = res.uniforms?.numTex?.value;
    if (!procEmissive && !textures.numberTexture && typeof resources.textures?.[num] === "string") {
      textures.numberTexture = resolve(resources.textures[num]);
    }
  }
  // A runnable custom shader: its uniform values (manifest colours and textures, plus the ones
  // DDB's code drives) resolved here.
  const custom =
    typeof material?.shader === "string"
      ? shaderWithValues(ctx, material.shader, material.uniforms, "ddbS", textures)
      : null;
  const node = typeof material?.nodeJson === "string" ? nodes.get(material.nodeJson) ?? null : null;
  if (node) for (const t of node.textures) textures[t.uniform] = t.url;
  return {
    die,
    name,
    props,
    textures,
    procedural,
    node,
    nodeJson: material?.nodeJson ?? null,
    custom,
    procEmissive,
    setSlug: setPath.split("/").pop(),
  };
}

/**
 * An animation group file, or a clone of one retargeted at other nodes (Rime: one "icicles"
 * file, cloned per face as icicles1..icicles20 aimed at Icicles1..Icicles20).
 */
function animationRef(ctx, name) {
  const { resources, resolve } = ctx;
  const g = resources.animationGroups?.[name];
  if (typeof g === "string") return { url: resolve(g) };
  for (const group of Object.values(resources.animationGroups ?? {})) {
    const clone = group?.animationClones?.[name];
    if (clone && typeof group.animationJson === "string") {
      return { url: resolve(group.animationJson), retarget: (clone.targetedAnimations ?? []).map((t) => t.targetId) };
    }
  }
  return { url: null };
}

/** One animation on a trigger, its file resolved and the tray's override for it attached. */
function animationEntry(ctx, x) {
  return {
    name: x.definition,
    trigger: x.triggerStart,
    stop: [].concat(x.triggerStop ?? []),
    loop: !!x.loop,
    value: x.value,
    ...animationRef(ctx, x.definition),
    override: ctx.groupOverrides[x.definition] ?? null,
  };
}

/**
 * A node's animation list. An entry may be an array of alternatives (Planar Summoning's summons),
 * each one animation or an array of them: kept as { choices } and picked at random each time a
 * trigger is handled, as DDB's tray does (effects.mjs expandAnimations).
 */
function animationList(ctx, list) {
  return (list ?? []).map((x) => (Array.isArray(x)
    ? { choices: x.map((c) => [].concat(c).filter((a) => a?.definition).map((a) => animationEntry(ctx, a))) }
    : animationEntry(ctx, x))).filter((x) => x.choices || x.name);
}

/** A node's sounds on triggers, files resolved. */
function soundList(ctx, list) {
  const { resources, resolve } = ctx;
  return (list ?? []).map((x) => ({
    trigger: x.triggerStart,
    url: resources.sounds?.[x.definition] && resolve(resources.sounds[x.definition]),
  }));
}

/**
 * Sibling models (siblings.mjs): a node with its own model, materials, animations and sounds,
 * drawn with the die. numbersPlane siblings are the result label (result-label.mjs).
 */
function siblingInfo(ctx, die, name) {
  const { manifest, resources, resolve } = ctx;
  const node = manifest[name];
  const rel = node && resources.models?.[node.modelFile];
  if (!rel || (/^numbersPlane/).test(name)) return null;
  const materials = new Map(Object.entries(node.materials ?? {}).map(([n, m]) => {
    const def = typeof m === "string" ? resources.materials?.[m] ?? null : m;
    return [n, { ...materialInfo(ctx, die, n, def), sibling: true, disableShadow: !!def?.disableShadow }];
  }));
  return {
    name,
    modelUrl: resolve(rel),
    billboard: node.billboardMode === 2,
    randomRotation: !!node.randomRotation,
    materials,
    animations: animationList(ctx, node.animations),
    sounds: soundList(ctx, node.sounds),
    textureUrls: [...materials.values()].flatMap((m) => Object.values(m.textures)),
  };
}

/**
 * Per die: model URL and every material. A model's meshes name their glTF material after the
 * manifest key (baseMat, numberMat, ...); "default" is the mesh with no glTF material (all of a
 * .gltf template die, the glass body of a Dice of Many Things die).
 */
function dieInfo(ctx, die) {
  const { manifest, resources, resolve } = ctx;
  const entry = manifest[die];
  if (!entry) return null;
  const modelRel = resources.models?.[entry.modelFile] ?? resources.models?.[die];
  if (!modelRel) return null;
  // A material given as a name refers to a shared definition in resources.materials (Rime's
  // "Ice": "icicle"). Crit node materials (Rime's mist) are effects DDB only shows on a crit:
  // hidden. Other Babylon node materials (nodeJson: potion liquid, Sanguine's core, nebulas) are
  // real parts, drawn by their compiled graph (node-material.mjs), or plain when it cannot be.
  const defs = Object.entries(entry.materials ?? {}).map(([n, m]) => [
    n,
    typeof m === "string" ? (resources.materials?.[m] ?? null) : m,
  ]);
  // Rime's mist is drawn as DDB's tray draws it (material.mjs applyMistMaterial), shown by
  // its crit animation.
  const trayMist = (m) => String(m.nodeJson).includes("mist");
  const hidden = defs
    .filter(([n, m]) => !m || typeof m !== "object" || (m.nodeJson && (/crit/i).test(n) && !trayMist(m)))
    .map(([n]) => n);
  const entries = defs.filter(([n]) => !hidden.includes(n));
  if (!entries.length) entries.push(["default", { properties: {} }]);
  const materials = new Map(entries.map(([name, m]) => [name, materialInfo(ctx, die, name, m)]));
  // Fallback for glTF materials the manifest does not name: the first plain (non node graph)
  // manifest material, else nothing (Mythic's d6 lists only its Nebula; its faces keep glTF looks).
  const first =
    [...materials.values()].find((m) => !m.nodeJson) ?? materialInfo(ctx, die, "default", { properties: {} });
  const siblings = (entry.siblingNodes ?? []).map((n) => siblingInfo(ctx, die, n)).filter(Boolean);
  return {
    ...first,
    modelUrl: resolve(modelRel),
    materials,
    hiddenMaterials: hidden,
    // DSN mesh material -> manifest material, by glTF material name. A mesh with no glTF
    // material takes "default" (else the first plain one). A named glTF material the manifest
    // does not list gets null: DDB leaves those as the model has them (Masterwork, Concord
    // Jewel, Mythic's faces), so the caller should too.
    materialFor: (gltfName) => (gltfName ? (materials.get(gltfName) ?? null) : (materials.get("default") ?? first)),
    textureUrls: dieTextureUrls(ctx, entry, materials, siblings),
    siblings,
    // Effects on DDB triggers (effects.mjs), files resolved.
    sounds: soundList(ctx, entry.sounds),
    particles: particleList(ctx, entry),
    shaderUrls: Object.fromEntries(
      Object.entries(resources.shaders ?? {}).map(([k, v]) => [
        k,
        (v?.fragmentShader ?? v?.pixelShader) && resolve(v.fragmentShader ?? v.pixelShader),
      ]),
    ),
    resultLabel: resultLabel(ctx, die, entry),
    // The set's dice-hit sounds (collision1..3): DDB picks one per collision.
    collisionSounds: Object.entries(resources.sounds ?? {})
      .filter(([k, v]) => (/^collision\d*$/i).test(k) && typeof v === "string")
      .map(([, v]) => resolve(v)),
    animations: animationList(ctx, entry.animations),
    // Value-specific rollComplete animations that are glTF clips in the model (no animation file):
    // their end poses show the result (Dice of Vecna's eye d20). value -> clip name.
    restClip: restClip(entry, resources),
    resultClips: new Map(
      (entry.animations ?? [])
        .filter(
          (x) => x.triggerStart === "rollComplete" && x.value !== undefined && !animationRef(ctx, x.definition).url,
        )
        .map((x) => [x.value, x.definition]),
    ),
    physics: { mass: entry.mass, friction: entry.friction, restitution: entry.restitution },
  };
}

// The sibling that is a die's result label (numbersPlaneMaxRoll<Die> is a max-roll effect, not one).
const RESULT_LABEL = /^numbersPlane(?!MaxRoll)/;

/** Every texture a die's dice use: its materials', its result label's, its particles' and its siblings'. */
function dieTextureUrls(ctx, entry, materials, siblings) {
  const { manifest, resources, resolve } = ctx;
  return [...new Set([
    ...[...materials.values()].flatMap((m) => Object.values(m.textures)),
    ...(entry.siblingNodes ?? [])
      .filter((n) => RESULT_LABEL.test(n))
      .flatMap((n) => Object.values(manifest[n]?.materials ?? {}))
      .flatMap((m) => [m?.properties?.albedoTexture, m?.properties?.opacityTexture])
      .map((k) => resources.textures?.[k])
      .filter((v) => typeof v === "string")
      .map(resolve),
    ...(entry.particleSystems ?? []).flatMap((x) => {
      const def = resources.particleSystems?.[x.definition] ?? {};
      return [def.particleTexture, ...Object.values(def.uniforms ?? {}).map((u) => u?.value)]
        .map((k) => resources.textures?.[k])
        .filter((v) => typeof v === "string")
        .map(resolve);
    }),
    ...siblings.flatMap((s) => s.textureUrls),
  ])];
}

/**
 * Babylon particle systems on DDB triggers (particles.mjs). Files resolved; the particle JSON and
 * any custom fragment shader are fetched when first used.
 */
function particleList(ctx, entry) {
  const { resources, resolve } = ctx;
  return (entry.particleSystems ?? []).map((x) => {
    const def = resources.particleSystems?.[x.definition] ?? {};
    const tex = (key) => (typeof resources.textures?.[key] === "string" ? resolve(resources.textures[key]) : null);
    return {
      name: x.definition,
      trigger: x.triggerStart,
      stop: [].concat(x.triggerStop ?? []),
      loop: !!x.loop,
      value: x.value,
      url: typeof def.particleJson === "string" ? resolve(def.particleJson) : null,
      texture: tex(def.particleTexture),
      uniforms: Object.fromEntries(
        Object.entries(def.uniforms ?? {})
          .filter(([, u]) => u?.type === "texture")
          .map(([k, u]) => [k, tex(u.value)]),
      ),
    };
  }).filter((x) => x.url);
}

/** A floating result label (sibling numbersPlane<Die> with a number atlas; result-label.mjs). */
function resultLabel(ctx, die, entry) {
  const { manifest, resources, resolve } = ctx;
  const name = (entry.siblingNodes ?? []).find((n) => RESULT_LABEL.test(n));
  const sib = name && manifest[name];
  const props = sib?.materials && Object.values(sib.materials)[0]?.properties;
  const model = sib && resources.models?.[sib.modelFile];
  const tex = (k) => (typeof resources.textures?.[k] === "string" ? resolve(resources.textures[k]) : null);
  if (!model || !props?.albedoTexture) return null;
  return {
    modelUrl: resolve(model),
    color: tex(props.albedoTexture),
    alpha: tex(props.opacityTexture ?? props.albedoTexture),
    d100: die === "d100",
  };
}
