// DDB manifest material properties (Babylon PBRMaterial names) -> three MeshStandardMaterial,
// plus a shader patch for the coloured numbers and an approximation of DDB's marble shader.
//
// Mapping:
//   albedoTexture   -> map (sRGB), or the marble source when marble* params are present
//   bumpTexture     -> normalMap (it is a normal map despite the name)
//   metallicTexture -> metalnessMap (three reads B), and roughnessMap when
//                      useRoughnessFromMetallicTextureGreen (three reads G): glTF ORM packing
//   roughnessTexture-> roughnessMap
//   emissiveTexture/Color/Intensity -> emissiveMap/emissive/emissiveIntensity
//   alpha, transparencyMode, alphaMode, opacityTexture, backFaceCulling -> DDB's tray transparency
//   glitterNoiseTexture, glitterPatternTexture, glitterScale -> view-dependent sparkle (shader)
//   metallic, roughness -> scalars; albedoColor -> color; indexOfRefraction -> ior (glb materials
//                      load as MeshPhysicalMaterial: they carry KHR_materials_ior/specular)
//   numberTexture   -> numbers atlas on UV0, glyph = dark pixel; tinted with numberColor
// Bronze has no numberTexture and its <die>_numbers-gs atlases are blank white, its numbers are
// only engraved in the normal map, so for that case the number mask is derived from the normal
// map's tilt (the engraving walls).

import { DDB_TO_DSN_SCALE } from "./layouts.mjs";
import { SIMPLEX_GLSL } from "./node-material.mjs";
import { markBusy } from "./ticker.mjs";
import { log } from "./log.mjs";

const LUMA = "vec3(0.2126, 0.7152, 0.0722)";

// Tunables (match by eye against DDB's dice tray).
export const TUNING = {
  // Numbers from a numberTexture are drawn as DDB's three.js tray draws them (DDB_NUMBERS_DDB):
  // a flat, unlit numberColor (sRGB) replaces the lit diffuse where the atlas covers more than 0.1,
  // no specular there, the atlas bumped into the normal (numberBumpScale, default 0.1), and after
  // a roll the top face's numbers pulse (numbersMode 1) or fade in (2) to numberHighlightColor.
  // A procedural number atlas (Rime) is drawn lit instead, with an outline (DDB_NUMBERS_TEXTURE).
  numberGlow: 0,          // emissive boost on numbers from a numberTexture (0: none)
  numberFillHighlight: 0.5, // number fill = mix(numberColor, numberHighlightColor, this); DDB's
  // Ekon digits read between the two
  numberOutline: 0.85,    // dark outline round atlas numbers (DDB draws one), 0 = off
  numberOutlineTexels: 2, // outline width in atlas texels
  numberOutlineColor: "#140800",
  normalNumberTint: 0.55,  // numberColor tint on normal-map engraving (Blacksmith). Their manifests say
  // useNumbers false: DDB colours nothing, the digits read through the
  // engraving's shading. A half-strength tint matches DDB's tray by eye.
  normalMaskLow: 0.08,    // normal-derived number mask: tilt where tint starts...
  normalMaskHigh: 0.3,    // ...and where it is full
  nodeWorldScale: 1,      // DDB world units per DDB model unit, for node graphs
  particlesOverDice: true, // particles drawn without depth test (see particles.mjs)
  resultLabelSize: 1,     // floating result numbers (Spelljammer) vs the plane model
  particleSize: 6,        // particle quad size vs Babylon's size (by eye against the tray)
  // DDB materials reflect DDB's own tray environment (environment.jpg, an equirectangular
  // panorama) at the manifest's environmentIntensity (default 1), as DDB's tray. Without the
  // image they reflect DSN's scene environment, scaled by this:
  envIntensity: 2.5,
  envRotation: [Math.PI, 0, 0], // glTF-loaded textures are not flipped: the panorama is upside down
  // useAmbientOcclusionFromMetallicTextureRed (83 sets): DDB's tray uses the metallic texture as
  // an ambient occlusion map at strength 2; ambientTexture at ambientTextureStrength.
  aoFromMetallic: true,
  numberRoughness: 0.6,   // painted numbers: matte, not metal
  // Environment reflection scale on clear glass: sub-surface refraction (Raw Amethyst) and
  // near-invisible shells (Planar Summoning), where three's reflections would white out the body.
  refractionEnv: 0.3,
  transmissionEnvCut: true, // cut those reflections on transmissive sub-surface too
  // DDB's tray lights its dice with the environment plus a white ambient light (1) and a white
  // directional light (1) at (10, 10, 20) (z up). DSN's scene has a hemisphere light (1.5) and a
  // faint warm directional light; they are shared by every die, so DDB materials swap them in
  // the shader: DDB's ambient and sun added, DSN's hemisphere and sun (read from the scene on
  // each roll, syncLights) taken back out.
  ddbLights: true,
  // DDB's tray dissolves a die as it is removed: pixels whose dissolveTexture value is below a
  // value rising 1 per second are discarded (startDissolve). Sets with a dissolveTexture.
  dissolve: true,
  // Clear coat as DDB's tray maps it (clearCoatIOR -> clearcoat amount, clearCoatRoughness,
  // clearCoatTexture, clearCoatBumpTexture, and the clearCoat { intensity, roughness, bumpTexture }
  // block). Needs MeshPhysicalMaterial (physicalFor).
  clearcoat: true,
  // DSN renders with ACES tone mapping, which darkens and desaturates DDB's colours (Babylon's tray
  // uses none). Set from the client setting "toneMapping" at init; false = DDB dice skip it.
  toneMapped: false,
  // DDB's three.js tray lifts emissive light toward luminance 1 and blooms
  // whatever ends brighter than 0.99, after holding non-emissive light just under that. The lift
  // is what makes glowing numbers read bold and bright (Raw Amethyst, Themberchaud's magma).
  emissiveBoost: true,    // the lift: weak emissive up to 5x, strong emissive scaled to luminance 1
  bloom: true,            // DDB dice give DSN's glow pass (its "glow" setting) DDB's bloom input...
  bloomThreshold: 0.99,   // ...DDB's luminance threshold...
  bloomSmoothing: 0.025,  // ...and its soft edge...
  // ...scaled by this. 0 = DDB dice do not bloom: DDB's tray shows no visible halo, while DSN's
  // UnrealBloom (strength 1.1, five mips, alpha from luminance) halos them widely and greys the
  // canvas (0.15 and 0.3 checked in Foundry). Without the swap, DSN would bloom the lifted
  // emissive of emissive-mapped DDB materials at full strength.
  bloomLevel: 0,
};

// DDB's tray: a die's world units per model unit (its per-die meshSizeMultiplier x 0.85).
const MESH_SIZE = { d4: 1.6, d6: 1.3, d8: 1.4, d10: 1.4, d12: 1.7, d20: 1.7, d100: 1.4 };
const DDB_DIE_SIZE = Object.fromEntries(Object.entries(MESH_SIZE).map(([d, m]) => [d, m * 0.85]));
/** A die's DDB world units per model unit; a die type DDB does not size gets a mid-range size. */
const dieSize = (die) => DDB_DIE_SIZE[die] ?? 1.2;

// DDB's tray environment panorama, loaded once (loadEnvironment) before die models load.
export const DDB_ENV = { texture: null };

/**
 * Loads DDB's tray environment through a TextureBank (DSN's three): sRGB, equirectangular (three
 * prefilters it for PBR itself). Resolves to null when the file is missing.
 */
export async function loadEnvironment(bank, url) {
  try {
    const tex = await bank.get(url, { srgb: true });
    tex.mapping = 303; // EquirectangularReflectionMapping
    tex.needsUpdate = true;
    DDB_ENV.texture = tex;
  } catch (err) {
    log.warn("DDB tray environment not loaded, using DSN's", err?.message ?? err);
  }
  return DDB_ENV.texture;
}

// three's MeshPhysicalMaterial from DSN's three (DSN does not export it; see loadPhysicalClass).
export const PHYSICAL = { ctor: null };

/**
 * Gets MeshPhysicalMaterial from a GLTFLoader built on DSN's three: a one-material glTF with a
 * transmission extension parses to one.
 */
export async function loadPhysicalClass(loader) {
  const json = JSON.stringify({
    asset: { version: "2.0" },
    extensionsUsed: ["KHR_materials_transmission"],
    materials: [{ extensions: { KHR_materials_transmission: { transmissionFactor: 1 } } }],
  });
  const gltf = await new Promise((res, rej) => loader.parse(json, "", res, rej));
  const material = await gltf.parser.getDependency("material", 0);
  PHYSICAL.ctor = material.constructor;
  return PHYSICAL.ctor;
}

/**
 * DDB's tray transparency: any alpha sets the opacity and transparency; transparencyMode 2/3,
 * alphaMode 7 or alpha < 1 blend without depth writes (alphaMode 1 additive, 6 one/one, 7
 * premultiplied); transparencyMode 1/3 alpha-test at 0.5. The opacity texture is three's alphaMap
 * (read through its alpha channel, see patchShader) and backFaceCulling false is double-sided.
 */
function applyDdbTransparency(material, p, alpha) {
  // Plain three properties a manifest may set directly.
  for (const k of ["transparent", "opacity", "depthWrite", "depthTest", "blending", "alphaTest", "side"]) {
    if (p[k] !== undefined) material[k] = p[k];
  }
  if (p.useThreeTransparency) return;
  if (alpha !== undefined) {
    material.opacity = alpha;
    material.transparent = true;
  }
  const blend =
    p.transparencyMode === 2 || p.transparencyMode === 3 || p.alphaMode === 7 || (alpha !== undefined && alpha < 1);
  if (p.transparencyMode === 1 || p.transparencyMode === 3) material.alphaTest = 0.5;
  if (!blend) return;
  material.transparent = true;
  material.depthWrite = false;
  if (p.alphaMode === 1) {
    material.blending = 2; // AdditiveBlending
  } else if (p.alphaMode === 6) {
    Object.assign(material, { blending: 5, blendSrc: 201, blendDst: 201, blendEquation: 100 }); // custom One/One, Add
  } else {
    material.blending = 1; // NormalBlending
    if (p.alphaMode === 7) material.premultipliedAlpha = true;
  }
}

/** Whether DDB's tray draws this material with physical transmission (see applyDdbMaterial). */
export function wantsTransmission(info) {
  return info?.props?.subSurface?.refractionIntensity !== undefined;
}

/** Whether the material has a clear coat in DDB's tray (clearCoatIOR is its amount there). */
export function wantsClearcoat(info) {
  const p = info?.props ?? {};
  return TUNING.clearcoat && (p.clearCoatIOR !== undefined || p.clearCoat?.intensity !== undefined);
}

/**
 * A MeshPhysicalMaterial copy of a glTF MeshStandardMaterial, for transmission (DDB's tray builds
 * every die material as physical). Returns the material unchanged when not needed or possible.
 * Physical: the material class of the renderer's three (DSN's by default).
 */
export function physicalFor(material, info, Physical = PHYSICAL.ctor) {
  if (
    !Physical ||
    material.isMeshPhysicalMaterial ||
    !material.isMeshStandardMaterial ||
    !(wantsTransmission(info) || wantsClearcoat(info))
  ) {
    return material;
  }
  const physical = new Physical();
  // The standard part only: MeshPhysicalMaterial.copy would read physical fields the source lacks.
  Object.getPrototypeOf(Physical.prototype).copy.call(physical, material);
  physical.defines = { STANDARD: "", PHYSICAL: "" };
  return physical;
}

/** Sets each DDB transmissive material's attenuation distance for its mesh's world scale. */
export function scaleAttenuation(root) {
  root.updateWorldMatrix(true, true);
  root.traverse((o) => {
    const mats = [o.material].flat().filter((m) => m?.userData?.ddbAttenuation);
    if (!mats.length) return;
    const e = o.matrixWorld.elements;
    const scale = Math.hypot(e[0], e[1], e[2]);
    for (const m of mats) m.attenuationDistance = m.userData.ddbAttenuation * scale;
  });
}

export function materialMode(info) {
  const p = info.props;
  const t = info.textures;
  const marble = p.marbleAmplitude !== undefined && !!t.albedoTexture;
  const glitter = !!t.glitterNoiseTexture;
  let numbers = "none";
  // useNumbers false turns the atlas off (DDB's tray: useNumbers ?? !!numberTexture; Flourishing).
  if (t.numberTexture && p.useNumbers !== false) numbers = "texture";
  else if (t.bumpTexture && typeof p.bumpTexture === "string" && p.bumpTexture.startsWith(`${info.die}_`)) numbers = "normal";
  return { marble, numbers, glitter };
}

/**
 * Applies a die's DDB material to the (cloned) material DSN hands us. Textures arrive async:
 * they are assigned when loaded and the material is flagged for recompile, which DSN tolerates.
 */
export function applyDdbMaterial(material, info, bank) {
  applyEnvironment(material, info);
  if (!info) return material; // a glTF material the manifest does not list: kept as the model has it
  const mode = materialMode(info);
  // DDB-style marble needs its noise (the set's dissolveTexture). Without one (Themberchaud's
  // baseMat) DDB's tray shows the plain albedo, so the material is not marbled.
  if (mode.marble && !info.textures.dissolveTexture) mode.marble = false;
  applyBaseProperties(material, info);
  const transmit = wantsTransmission(info) && material.isMeshPhysicalMaterial;
  if (transmit) applyTransmission(material, info);
  // Babylon sub-surface refraction (Raw Amethyst) shows the dark tinted interior, not a mirror.
  if (info.props.subSurface?.isRefractionEnabled && (!transmit || TUNING.transmissionEnvCut)) {
    material.envMapIntensity *= TUNING.refractionEnv;
  }
  const coat = wantsClearcoat(info) && material.isMeshPhysicalMaterial;
  if (coat) applyClearcoat(material, info.props);
  applySurface(material, info);

  // Node graphs DDB's tray replaces with hand-written materials, ported: the potion liquid
  // (Healing, Heroism), the nebula (Mythic, Enlightenment), Cathedral's spinning flare, Sanguine's
  // pumping core and Rime's crit mist. Other graphs are compiled (applyNodeMaterial).
  if (typeof info.nodeJson === "string") {
    if (info.nodeJson.includes("liquid")) return applyLiquidMaterial(material, info);
    if (info.nodeJson.includes("black-hole")) return applyBlackHoleMaterial(material);
    if (info.nodeJson.includes("tilingSpinny")) return applySpinnyMaterial(material, info, bank);
    if (info.nodeJson.includes("sanguine")) return applySanguineMaterial(material, info, bank);
    if (info.nodeJson.includes("mist")) return applyMistMaterial(material, info, bank);
  }
  if (info.node) return applyNodeMaterial(material, info, bank);
  if (info.custom) return applyCustomMaterial(material, info, bank);

  const ddb = standardMaterialData(material, info, mode);
  if (info.procEmissive) {
    ddb.procEmissive = info.procEmissive;
    ddb.procUniforms = shaderUniforms(material, info.procEmissive, bank, {
      dieValue: 0,
      lastEvent: 0,
      lastEventTime: 0,
    });
  }
  material.userData.ddb = ddb;
  applyFeatureDefines(material, info, mode);
  assignTextures(material, info, mode, bank, { coat, transmit });
  return material;
}

// DSN's three classes, taken from the material itself (DSN does not export three).
const colorClass = (material) => material.color.constructor;

// Manifest colours are Babylon Color3 hex values, used as linear values by Babylon's PBR shader;
// three's Color.set("#hex") would treat them as sRGB and darken them.
const linearColor = (material, hex) => new (colorClass(material))().setStyle(hex, LINEAR);

/** The environment map and tone mapping every die material gets, listed in the manifest or not. */
function applyEnvironment(material, info) {
  // DDB's tray lights dice with a brighter environment than DSN's scene: reflections are scaled up
  // for every DDB material (and by the manifest's environmentIntensity where it gives one).
  const ddbEnv = DDB_ENV.texture && "envMapIntensity" in material;
  if ("envMapIntensity" in material) {
    material.envMapIntensity = (ddbEnv ? 1 : TUNING.envIntensity) * (info?.props?.environmentIntensity ?? 1);
  }
  if (ddbEnv) {
    material.envMap = DDB_ENV.texture;
    material.envMapRotation?.set(...TUNING.envRotation);
  }
  material.toneMapped = TUNING.toneMapped;
}

/** Colour, metal, roughness, normal scale and transparency from the manifest. */
function applyBaseProperties(material, info) {
  const p = info.props;
  const t = info.textures;
  material.color.copy(linearColor(material, p.albedoColor ?? "#ffffff"));
  if (p.indexOfRefraction !== undefined && "ior" in material) material.ior = p.indexOfRefraction;
  material.metalness = p.metallic ?? 0;
  material.roughness = p.roughness ?? 0.5;
  // A manifest normalScale (DDB's tray overrides: the Blacksmith pack, Raw Amethyst) scales both axes.
  const ns = Array.isArray(p.normalScale) ? p.normalScale : [1, 1];
  material.normalScale.set(ns[0], ns[1]);
  // alpha 0 with an opacityTexture: DDB fades the part in with an animation (Icy Throne's
  // numbers); shown here. Sibling models keep it: their animations fade them in (siblings.mjs).
  const alpha = p.alpha === 0 && t.opacityTexture && !info.sibling ? 1 : p.alpha;
  applyDdbTransparency(material, p, alpha);
}

/**
 * Babylon sub-surface refraction (Raw Amethyst). DDB's three.js tray maps sub-surface onto
 * physical transmission: refractionIntensity -> transmission, its refractionTexture ->
 * transmissionMap, the thickness range's mean (5 without one) and thicknessTexture -> thickness,
 * volumeIndexOfRefraction -> ior, and the tint (tintColor, else subSurface.tintColor, else
 * clearCoatTintColor; sRGB) -> attenuationColor over a 0.25 attenuation distance. Translucency
 * settings are not read (the Monster Manual pack and Tarrasque have no refractionIntensity, so DDB
 * shows nothing for them either).
 */
function applyTransmission(material, info) {
  const p = info.props;
  const ss = p.subSurface;
  const Color = colorClass(material);
  material.transmission = ss.refractionIntensity;
  if (ss.volumeIndexOfRefraction !== undefined) material.ior = ss.volumeIndexOfRefraction;
  const thickness =
    ss.minimumThickness !== undefined && ss.maximumThickness !== undefined
      ? (ss.minimumThickness + ss.maximumThickness) / 2
      : 5;
  material.thickness = thickness * DDB_TO_DSN_SCALE; // three scales it by the model matrix, as DDB's
  const tint = p.tintColor ?? ss.tintColor ?? p.clearCoatTintColor;
  if (tint) {
    material.attenuationColor.copy(new Color(tint));
    // Attenuation distance is in world units; DDB's dice are DDB_DIE_SIZE world units per model
    // unit. Kept as a ratio to the model and set per mesh from its world scale (scaleAttenuation).
    material.userData.ddbAttenuation = (0.25 * DDB_TO_DSN_SCALE) / dieSize(info.die);
    material.attenuationDistance = material.userData.ddbAttenuation;
  }
}

/** Babylon's clear coat block (or its older flat properties) as three's clearcoat. */
function applyClearcoat(material, p) {
  material.clearcoat = p.clearCoat?.intensity ?? p.clearCoatIOR;
  const r = p.clearCoat?.roughness ?? p.clearCoatRoughness;
  if (r !== undefined) material.clearcoatRoughness = r;
}

/** Shells, sides and emissive colour. */
function applySurface(material, info) {
  const p = info.props;
  // Near-invisible glass shells over an inner layer (Planar Summoning's alpha 0.06 rainbow shell):
  // three's premultiplied reflections would white out the face under them; Babylon's do not.
  // They also must not write depth: the shell and what is inside share a centre, so three's
  // back-to-front sort can draw the shell first and its depth then hides the inside (Planar's
  // rainbow nebula).
  if (material.transparent && material.opacity < 0.2) {
    material.envMapIntensity *= TUNING.refractionEnv;
    material.depthWrite = false;
  }
  // Babylon's backFaceCulling decides the side, whatever the glTF's doubleSided says: Planar
  // Summoning's inward-facing "Reversed" shell is doubleSided in the glTF but culled on DDB, so
  // only its far wall shows behind the nebula (drawn double-sided it hid the nebula).
  if (p.backFaceCulling === true) material.side = 0; // FrontSide
  else if (p.backFaceCulling === false) material.side = 2; // DoubleSide
  // A procedural emissive texture (DDB shader, not run here) would mask the colour: without it the
  // whole die glows, so the colour is left off (Rime).
  const proceduralEmissive = hasProceduralEmissive(info);
  // Babylon multiplies the emissive texture by emissiveColor, which defaults to black: a texture
  // alone does not glow (Mythic's stone only shows when its max-roll animation raises the colour),
  // so without a manifest colour the glTF material's own emissive factor stands.
  // DDB's tray reads emissiveColor as sRGB (three's Color(hex)), unlike albedoColor.
  if (p.emissiveColor && (!proceduralEmissive || info.procEmissive)) {
    material.emissive.copy(new (colorClass(material))(p.emissiveColor));
  }
  if (p.emissiveIntensity !== undefined) material.emissiveIntensity = p.emissiveIntensity;
}

// A procedural emissive texture: a DDB shader, run only when it can be adapted (info.procEmissive).
const hasProceduralEmissive = (info) => !!info.procedural?.emissiveTexture;

/** userData.ddb for the standard shader path (patchShader): the uniforms its features read. */
function standardMaterialData(material, info, mode) {
  const p = info.props;
  const Color = colorClass(material);
  const raw = (hex) => linearColor(material, hex);
  // Numbers from a procedural texture's atlas take its emissive colour (Rime: white frost).
  const numberHex = p.numberColor ?? (hasProceduralEmissive(info) ? p.emissiveColor : null) ?? "#000000";
  const fillTowards = mode.numbers === "texture" ? TUNING.numberFillHighlight : 0;
  return {
    mode,
    numberColor: { value: raw(numberHex) },
    numberHighlightColor: { value: raw(p.numberHighlightColor ?? p.numberColor ?? "#ffffff") },
    numberFill: { value: raw(numberHex).lerp(raw(p.numberHighlightColor ?? p.numberColor ?? "#000000"), fillTowards) },
    numberOutline: { value: mode.numbers === "texture" ? TUNING.numberOutline : 0 },
    numberOutlineTexels: { value: TUNING.numberOutlineTexels },
    numberOutlineColor: { value: new Color(TUNING.numberOutlineColor) },
    numberGlow: { value: mode.numbers === "texture" ? TUNING.numberGlow : 0 },
    // For DDB_NUMBERS_DDB: colours via three's Color(hex) (sRGB), white when absent, as DDB's tray.
    numberDdbColor: { value: new Color(p.numberColor ?? "#ffffff") },
    numberDdbHighlight: { value: new Color(p.numberHighlightColor ?? "#ffffff") },
    numberBump: { value: -(p.numberBumpScale ?? 0.1) },
    numberMode: { value: p.numbersMode ?? 1 },
    numberD4: { value: info.die === "d4" ? 1 : 0 },
    // The DDB model units -> DDB world units of this die (bump and d4 cut-off are in world units).
    dieSize: { value: dieSize(info.die) },
    // Per die after a roll (setDieResult): event 2 = rollComplete, the result face's object-space
    // normal (d4: the up direction), and when it happened.
    numberEvent: { value: 0 },
    numberEventTime: { value: 0 },
    numberTop: { value: [0, 0, 0] }, // a plain array uploads as a vec3
    numberMap: { value: null },
    numberInvert: { value: 0 },
    // Marble: the manifest's values, DDB's defaults.
    marbleMap: { value: null },
    marbleAmplitude: { value: p.marbleAmplitude ?? 0 },
    marbleNoise: { value: null },
    marbleDdbZoom: { value: p.marbleZoom ?? 0.5 },
    marbleDdbTiming: { value: p.marbleTiming ?? 0.025 },
    dissolveMap: { value: null },
    dissolve: DISSOLVE_OFF, // shared "not dissolving"; a removed die's copy gets its own
    dieType: { value: parseInt(info.die.slice(1)) || 0 },
    glitterNoise: { value: null },
    glitterPattern: { value: null },
    glitterScale: { value: p.glitterScale ?? 1 },
  };
}

/** The shader features (patchShader) this material turns on. */
function applyFeatureDefines(material, info, mode) {
  const p = info.props;
  const t = info.textures;
  material.defines = { ...(material.defines ?? {}) };
  if (info.procEmissive) material.defines.DDB_PROC_EMISSIVE = "";
  else material.defines.DDB_EMISSIVE_BOOST = ""; // DDB's tray skips Rime
  if (TUNING.ddbLights) material.defines.DDB_LIGHTS = "";
  if (mode.marble) material.defines.DDB_MARBLE_DDB = "";
  if (TUNING.dissolve && t.dissolveTexture) material.defines.DDB_DISSOLVE = "";
  // DDB's tray glitter needs a normal map, as DDB's tangents do.
  if (mode.glitter && (p.glitterScale ?? 0) > 0 && t.bumpTexture) material.defines.DDB_GLITTER_DDB = "";
  // Rime's procedural number atlas is drawn lit (DDB's tray draws Rime with its own material).
  const ddbNumbers = mode.numbers === "texture" && !info.procEmissive;
  if (mode.numbers === "texture") material.defines[ddbNumbers ? "DDB_NUMBERS_DDB" : "DDB_NUMBERS_TEXTURE"] = "";
  if (mode.numbers === "normal") material.defines.DDB_NUMBERS_NORMAL = "";
}

/**
 * assign(url, opts, apply) for one material. Textures arrive after the material is in use: each
 * goes onto the material and onto the copies made of it while textures were still loading
 * (ownMaterial, effects.mjs: per-die copies for the number glow, liquid wobble and animations; the
 * list is shared through their userData and emptied once every texture is in). Without this a copy
 * made before its texture loaded stayed without it: a pale die on a session's first roll.
 */
function textureAssigner(material, bank) {
  const loads = (material.userData.ddbTextures = { pending: 0, copies: [] });
  return (url, opts, apply) => {
    if (!url) return;
    // A bank that has the texture already (preloaded for Polyhedron, whose material hook is
    // synchronous) gives it at once.
    const ready = bank.peek?.(url, opts);
    if (ready) {
      apply(ready, material);
      material.needsUpdate = true;
      return;
    }
    loads.pending++;
    const done = () => {
      if (--loads.pending === 0) loads.copies = [];
    };
    bank.get(url, opts).then((tex) => {
      for (const m of [material, ...loads.copies]) {
        apply(tex, m);
        m.needsUpdate = true;
      }
      done();
    }).catch((err) => {
      done();
      log.error(`texture ${url}`, err);
    });
  };
}

/** Starts loading every texture the material uses, each applied as it arrives. */
function assignTextures(material, info, mode, bank, { coat, transmit }) {
  const p = info.props;
  const t = info.textures;
  const ddb = material.userData.ddb;
  const assign = textureAssigner(material, bank);
  if (TUNING.dissolve) assign(t.dissolveTexture, {}, (tex) => (ddb.dissolveMap.value = tex));
  if (mode.marble) {
    assign(t.albedoTexture, { srgb: true }, (tex) => (ddb.marbleMap.value = tex));
    assign(t.dissolveTexture, {}, (tex) => (ddb.marbleNoise.value = tex));
  } else assign(t.albedoTexture, { srgb: true }, (tex, m) => (m.map = tex));
  // DDB's tray: a refractionTexture with no albedo is the colour map (Healing and Heroism's black
  // "empty": with their one/one blending the glass shows only its reflections).
  if (t.refractionTexture && !p.albedoColor && !t.albedoTexture) {
    assign(t.refractionTexture, { srgb: true }, (tex, m) => (m.map = tex));
  }
  // A layer whose albedo is its own number atlas (Dice of Planar Summoning's faces over a nebula):
  // a number decal, cut out by the atlas' alpha.
  if (p.albedoTexture && p.albedoTexture === p.numberTexture) {
    material.alphaTest = 0.5;
    material.transparent = false;
  }
  assign(t.bumpTexture, {}, (tex, m) => (m.normalMap = tex));
  assign(t.metallicTexture, {}, (tex, m) => {
    m.metalnessMap = tex;
    if (TUNING.aoFromMetallic && p.useAmbientOcclusionFromMetallicTextureRed) {
      m.aoMap = tex;
      m.aoMapIntensity = 2;
    }
    if (p.useRoughnessFromMetallicTextureGreen && !t.roughnessTexture) m.roughnessMap = tex;
  });
  // three multiplies roughness by roughnessMap.g, as DDB's tray does (its overrides raise the
  // Blacksmith pack's roughness to make up for it).
  assign(t.roughnessTexture, {}, (tex, m) => (m.roughnessMap = tex));
  if (mode.numbers === "texture") {
    assign(t.numberTexture, {}, (tex) => {
      ddb.numberMap.value = tex;
      ddb.numberInvert.value = darkBackground(tex.image) ? 1 : 0;
    });
  }
  assign(t.emissiveTexture, { srgb: true }, (tex, m) => (m.emissiveMap = tex));
  if (TUNING.aoFromMetallic) {
    assign(t.ambientTexture, {}, (tex, m) => {
      m.aoMap = tex;
      m.aoMapIntensity = p.ambientTextureStrength ?? 1;
    });
  }
  assign(t.opacityTexture, {}, (tex, m) => (m.alphaMap = tex));
  if (coat) {
    assign(t.clearCoatTexture, {}, (tex, m) => (m.clearcoatMap = tex));
    assign(t.clearCoatBumpTexture, {}, (tex, m) => (m.clearcoatNormalMap = tex));
  }
  if (transmit) {
    assign(t.subSurfaceRefractionTexture ?? t.refractionTexture, {}, (tex, m) => (m.transmissionMap = tex));
    assign(t.subSurfaceThicknessTexture, {}, (tex, m) => (m.thicknessMap = tex));
  }
  if (mode.glitter) {
    assign(t.glitterNoiseTexture, {}, (tex) => (ddb.glitterNoise.value = tex));
    assign(t.glitterPatternTexture, { srgb: true }, (tex) => (ddb.glitterPattern.value = tex));
  }
}

// A compiled Babylon node graph (node-material.mjs) draws this mesh: unlit, its own colour.
function applyNodeMaterial(material, info, bank) {
  const node = info.node;
  const ddb = { node, nodeTextures: {} };
  for (const t of node.textures) ddb.nodeTextures[t.uniform] = { value: null };
  material.userData.ddb = ddb;
  material.defines = { ...(material.defines ?? {}), DDB_NODE: "" };
  if (node.vertex) material.defines.DDB_NODE_VERTEX = "";
  material.transparent = node.alpha;
  material.depthWrite = !node.alpha;
  material.opacity = 1;
  material.side = info.props.backFaceCulling === false ? 2 : 0; // DoubleSide : FrontSide
  for (const t of node.textures) {
    bank.get(t.url).then((tex) => {
      ddb.nodeTextures[t.uniform].value = tex;
      material.needsUpdate = true;
    }).catch((err) => log.error(`node texture for ${info.nodeJson}`, err));
  }
  return material;
}

// DDB's tray's potion liquid (LiquidMaterial): its default values, Heroism's, and the fill level
// by the node file's size (small/medium). Colours as three's Color(style): sRGB-decoded.
function applyLiquidMaterial(material, info) {
  const Color = material.color.constructor;
  const c = (rgb) => new Color(rgb);
  const u = {
    u_TopColor: c("rgb(255, 0, 0)"), u_BottomColor: c("rgb(189, 0, 0)"), u_Color: c("rgb(255, 0, 0)"),
    u_Float1: 1.8, u_Float2: 0.4, u_Float3: 0.18, u_Float4: 2.5, u_Float5: 0.56, u_Float6: 5, u_Float7: 0.1,
    u_Color1: c("rgb(239, 1, 1)"), u_Float8: 0.2, u_Float9: 1.8, u_Float10: 0.79, u_Float11: 1, u_Float12: 5,
    u_Float13: 0.06, u_Cut: 1.2, u_Float14: 0.5, u_Float15: 1, u_Intensity: 0.37, u_Float16: -1.3,
    u_Color2: c("rgb(255, 26, 26)"),
  };
  const file = info.nodeJson;
  if (file.includes("small")) u.u_Cut = 0.3;
  if (info.setSlug === "heroism") {
    Object.assign(u, {
      u_TopColor: c("rgb(0, 107, 255)"), u_BottomColor: c("rgb(34, 130, 236)"), u_Color: c("rgb(1, 6, 7)"),
      u_Float1: 1.4, u_Float2: 1, u_Float3: 1, u_Float4: 5, u_Float5: 0.6, u_Float6: 5, u_Float7: 0.58,
      u_Color1: c("rgb(5, 150, 255)"), u_Float8: 0.59, u_Float9: 8.1, u_Float10: 0.42, u_Float11: 0.69,
      u_Float12: 4.35, u_Float13: 0.05, u_Cut: 0.8, u_Float14: 10, u_Float15: 2.4, u_Intensity: 0.6,
      u_Float16: -1.6, u_Color2: c("rgb(20, 51, 253)"),
    });
    if (file.includes("medium")) u.u_Cut = 0.45;
    if (file.includes("small")) u.u_Cut = 0.17;
  }
  material.userData.ddb = {
    liquid: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])),
    dieSize: { value: dieSize(info.die) },
    wobbleX: { value: 0 },
    wobbleZ: { value: 0 },
  };
  material.defines = { ...(material.defines ?? {}), DDB_LIQUID: "" };
  material.transparent = false;
  material.depthWrite = true;
  material.opacity = 1;
  material.side = 2; // DoubleSide: the back faces are the top surface (gl_FrontFacing)
  return material;
}

// DDB's LiquidMaterial fragment: world position relative to the die, in DDB world units, with
// the table normal (DSN world +Y) as up; output unlit. Wobble left at rest.
function patchLiquidShader(shader, ddb, time) {
  Object.assign(shader.uniforms, ddb.liquid, {
    iGlobalTime: time,
    ddbDieSize: ddb.dieSize,
    ddbModelScale: ddb.modelScale ?? DSN_MODEL_SCALE,
    u_WobbleX: ddb.wobbleX,
    u_WobbleZ: ddb.wobbleZ,
  });
  const decl = Object.entries(ddb.liquid).map(([k, v]) => `uniform ${typeof v.value === "number" ? "float" : "vec3"} ${k};`).join("\n");
  shader.vertexShader = shader.vertexShader
    .replace(
      "void main() {",
      "varying vec3 vDdbLiquidP;\nuniform float ddbDieSize;\nuniform float ddbModelScale;\nvoid main() {",
    )
    .replace(
      "#include <project_vertex>",
      /* glsl */ `#include <project_vertex>
  {
    // Our world units per DDB world unit, then the fragment relative to the die, DDB units.
    float s = length(modelMatrix[0].xyz) * ddbModelScale / ddbDieSize;
    vDdbLiquidP = ((modelMatrix * vec4(transformed, 1.0)).xyz - modelMatrix[3].xyz) / s;
  }`,
    );
  shader.fragmentShader = shader.fragmentShader
    .replace(
      "void main() {",
      /* glsl */ `varying vec3 vDdbLiquidP;
uniform float iGlobalTime;
uniform float u_WobbleX;
uniform float u_WobbleZ;
${decl}
${LIQUID_SIMPLEX}
void main() {`,
    )
    .replace(
      "#include <dithering_fragment>",
      /* glsl */ `
  {
    vec3 p = vDdbLiquidP * u_Float1;
    float x = p.z, v = p.y, z = p.x; // DDB's frame for up = +Y: right +Z, forward +X
    float top = step(gl_FrontFacing ? 1.0 : 0.0, 0.36);
    float v2 = v * u_Float2;
    float n1 = step(u_Float5, ddbSimplexPerlin3D(vec3(x, v2 - iGlobalTime * u_Float3, z) * u_Float4)) * u_Float6;
    float n2 = step(u_Float10, ddbSimplexPerlin3D(vec3(x, v2 - iGlobalTime * u_Float8, z) * u_Float9)) * u_Float11 * u_Float12;
    vec3 body = (u_BottomColor + u_Color * n1 * u_Float7 + u_Color1 * n2 * u_Float13) * (1.0 - top);
    float t = u_Float15 * iGlobalTime;
    float level = u_Cut + abs(ddbSimplexPerlin3D(vec3(x, v, z) * u_Float14 + t) * u_Intensity);
    float grad = v - level - u_Float16;
    gl_FragColor = vec4(u_TopColor * top + body * grad + u_Color2 * (1.0 - grad), 1.0);
    if (step(v, x * u_WobbleX + z * u_WobbleZ + level) < 0.36) discard;
  }
#include <dithering_fragment>`,
    );
}

// --- DDB's tray's other hand-written node materials ---
//
// Their textures are the ones embedded in the set's node graph (the tray embeds the same images),
// in graph block order: the tray's TextureTexture, Texture1Texture.

const nodeTextureUrls = (info) => [...(info.node?.textures ?? [])].sort((a, b) => a.block - b.block).map((t) => t.url);

// A texture of the set's bank, as a copy with the tray's settings (shared bank textures keep theirs).
function trayTexture(bank, url, { srgb = false, repeat = false } = {}, done) {
  if (!url) return;
  bank.get(url).then((tex) => {
    const t = tex.clone();
    t.flipY = false;
    t.colorSpace = srgb ? "srgb" : "";
    if (repeat) t.wrapS = t.wrapT = 1000; // RepeatWrapping
    t.needsUpdate = true;
    done(t);
  }).catch((err) => log.error(`node texture ${url.slice(0, 40)}`, err));
}

// What prepareModel baked into a geometry (model-prep.mjs), and its inverse: the shaders below
// work on the glTF's own vertex positions, as the tray's. Set per draw, as one material may draw
// several geometries (three calls a material's onBeforeRender before it binds the program; the
// matrix class comes from the object drawn, as DSN does not export three).
const bakes = new WeakMap(); // geometry -> { b, i }
const IDENTITY = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; // three uploads arrays as is
function bakeUniforms(material, onRender = null) {
  const u = { ddbBake: { value: IDENTITY() }, ddbBakeInv: { value: IDENTITY() } };
  material.onBeforeRender = function (_renderer, _scene, _camera, geometry, object) {
    const Matrix4 = object.matrixWorld.constructor;
    let m = bakes.get(geometry);
    if (!m) {
      const b = new Matrix4();
      if (geometry?.userData?.ddbBake) b.fromArray(geometry.userData.ddbBake);
      m = { b, i: b.clone().invert() };
      bakes.set(geometry, m);
    }
    u.ddbBake.value = m.b;
    u.ddbBakeInv.value = m.i;
    onRender?.(object, geometry);
    this.uniformsNeedUpdate = true;
  };
  return u;
}

// Cathedral's spinning flare (tilingSpinny): a plain lit material, white, its texture scrolling
// sideways at u_Float (-2) per second.
function applySpinnyMaterial(material, info, bank) {
  material.userData.ddb = { spinny: { u_Float: { value: -2 } } };
  material.defines = { ...(material.defines ?? {}), DDB_SPINNY: "" };
  material.color.setRGB(1, 1, 1);
  material.roughness = 1;
  material.metalness = 0;
  material.emissive?.setRGB(0, 0, 0);
  for (const k of ["emissiveMap", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "alphaMap", "map"]) {
    material[k] = null;
  }
  material.transparent = true;
  material.opacity = 1;
  trayTexture(bank, nodeTextureUrls(info)[0], { srgb: true, repeat: true }, (t) => {
    material.map = t;
    material.needsUpdate = true;
  });
  return material;
}

function patchSpinnyShader(shader, ddb, time) {
  Object.assign(shader.uniforms, ddb.spinny, { iGlobalTime: time });
  shader.vertexShader = shader.vertexShader
    .replace("void main() {", "uniform float u_Float;\nuniform float iGlobalTime;\nvoid main() {")
    .replace("#include <uv_vertex>", `#include <uv_vertex>
#ifdef USE_MAP
  vMapUv.x += u_Float * iGlobalTime;
#endif`);
}

// Sanguine's pumping core (SanguineCoreLightMaterial): unlit; the vertices move between the
// glTF's positions and their directions (a unit sphere), k = |0.5 - |sin(1.75 t)|| + 0.7, and the
// colour is the first texture plus (1 - k + 0.5) x the second.
function applySanguineMaterial(material, info, bank) {
  const u = {
    u_PumpRate: { value: 1.75 }, u_float: { value: 0.5 }, u_float1: { value: 0.7 },
    u_Vector: { value: [0.5, 0.5, 0.5] }, ddbTex0: { value: null }, ddbTex1: { value: null },
  };
  material.userData.ddb = { sanguine: u };
  material.defines = { ...(material.defines ?? {}), DDB_SANGUINE: "" };
  material.transparent = false;
  material.depthWrite = true;
  material.opacity = 1;
  material.side = 0;
  const [a, b] = nodeTextureUrls(info);
  trayTexture(bank, a, { srgb: true }, (t) => {
    u.ddbTex0.value = t;
    material.needsUpdate = true;
  });
  trayTexture(bank, b, {}, (t) => {
    u.ddbTex1.value = t;
    material.needsUpdate = true;
  });
  return material;
}

function patchSanguineShader(shader, ddb, time, material) {
  Object.assign(shader.uniforms, ddb.sanguine, { iGlobalTime: time }, bakeUniforms(material));
  shader.vertexShader = shader.vertexShader
    .replace("void main() {", /* glsl */ `uniform float iGlobalTime;
uniform float u_PumpRate;
uniform float u_float;
uniform float u_float1;
uniform mat4 ddbBake;
uniform mat4 ddbBakeInv;
varying vec2 vDdbUv;
varying float vDdbK;
void main() {`)
    .replace("#include <begin_vertex>", /* glsl */ `#include <begin_vertex>
  {
    vec3 p = (ddbBakeInv * vec4(transformed, 1.0)).xyz;
    float k = abs(-abs(sin(iGlobalTime * u_PumpRate)) + u_float) + u_float1;
    vDdbK = k;
    vDdbUv = uv;
    transformed = (ddbBake * vec4(mix(normalize(p), p, k), 1.0)).xyz;
  }`);
  shader.fragmentShader = shader.fragmentShader
    .replace("void main() {", /* glsl */ `uniform vec3 u_Vector;
uniform sampler2D ddbTex0;
uniform sampler2D ddbTex1;
varying vec2 vDdbUv;
varying float vDdbK;
void main() {`)
    .replace("#include <dithering_fragment>", /* glsl */ `#include <dithering_fragment>
  {
    vec3 rgb = texture2D(ddbTex0, vDdbUv).rgb;
    vec3 rgb1 = texture2D(ddbTex1, vDdbUv).rgb;
    gl_FragColor = vec4(rgb + (1.0 - vec3(vDdbK) + u_Vector) * rgb1, 1.0);
  }`);
}

// Rime's crit mist (MistMaterial): unlit, see-through, its texture scrolling sideways; turned to
// face world up whatever the die's turn, scaled up (u_Scale x 35, u_Scale animated) and moved
// (u_Vector) in the glTF's own frame. Shown and wiped away by the crit animation (u_Alpha,
// u_Removal, via material.attachedBlocks.N.value in effects.mjs).
function applyMistMaterial(material, info, bank) {
  const u = {
    u_Matrix: { value: IDENTITY() }, u_Scale: { value: 0.7 }, u_ScaleOverride: { value: 35 },
    u_Vector: { value: [1.75, 0, 4.15] }, u_Speed: { value: 1 }, u_Alpha: { value: 0 }, u_Removal: { value: 0 },
    ddbTex0: { value: null },
  };
  material.userData.ddb = { mist: u };
  material.defines = { ...(material.defines ?? {}), DDB_MIST: "" };
  material.transparent = true;
  material.depthWrite = false;
  material.opacity = 1;
  material.side = 0;
  trayTexture(bank, nodeTextureUrls(info)[0], { srgb: true, repeat: true }, (t) => {
    u.ddbTex0.value = t;
    material.needsUpdate = true;
  });
  return material;
}

function patchMistShader(shader, ddb, time, material) {
  const mist = ddb.mist;
  // The tray's u_Matrix: undo the world turn of the die's frame, then turn -Z to +Y, which in its
  // Z-up world lays the mist flat on the table. DSN's world is Y-up, where the mist's own frame
  // already lies flat: only the die's turn is undone. Our geometry is also turned by meshRotation
  // (inside the bake), which the tray's die frame does not have.
  const bake = bakeUniforms(material, (object, geometry) => {
    const Q = object.quaternion.constructor;
    const q = object.getWorldQuaternion(new Q());
    if (geometry?.userData?.ddbTurn) q.multiply(new Q().fromArray(geometry.userData.ddbTurn));
    if (!mist.u_Matrix.value?.isMatrix4) mist.u_Matrix.value = object.matrixWorld.clone();
    mist.u_Matrix.value.makeRotationFromQuaternion(q.invert());
  });
  Object.assign(shader.uniforms, mist, { iGlobalTime: time }, bake);
  shader.vertexShader = shader.vertexShader
    .replace("void main() {", /* glsl */ `uniform float iGlobalTime;
uniform mat4 u_Matrix;
uniform float u_Scale;
uniform float u_ScaleOverride;
uniform vec3 u_Vector;
uniform float u_Speed;
uniform mat4 ddbBake;
uniform mat4 ddbBakeInv;
varying vec2 vDdbUv2;
varying float vDdbY1;
void main() {`)
    .replace("#include <begin_vertex>", /* glsl */ `#include <begin_vertex>
  {
    vec3 p = (ddbBakeInv * vec4(transformed, 1.0)).xyz;
    vec3 q = (u_Matrix * vec4(p, 1.0)).xyz * u_Scale * u_ScaleOverride + u_Vector;
    transformed = (ddbBake * vec4(q, 1.0)).xyz;
    vDdbUv2 = vec2(iGlobalTime * u_Speed + uv.x, uv.y);
    vDdbY1 = uv.y;
  }`);
  shader.fragmentShader = shader.fragmentShader
    .replace("void main() {", /* glsl */ `uniform sampler2D ddbTex0;
uniform float u_Alpha;
uniform float u_Removal;
varying vec2 vDdbUv2;
varying float vDdbY1;
void main() {`)
    .replace("#include <dithering_fragment>", /* glsl */ `#include <dithering_fragment>
  {
    vec4 tex = texture2D(ddbTex0, vDdbUv2);
    if (abs(1.0 - vDdbY1) < u_Removal) discard;
    gl_FragColor = vec4(tex.rgb, tex.a * u_Alpha);
  }`);
}

// DDB's tray's black-hole material: a plain, opaque material whose colour is u_Color x
// (1 - fresnel), fresnel = (bias + |view . radial|)^5 with the bias breathing as
// 0.1 sin(6t) + 0.4. Radial: the vertex's direction from the mesh origin, in world orientation.
function applyBlackHoleMaterial(material) {
  const Color = material.color.constructor;
  material.userData.ddb = {
    blackHole: {
      u_Color: { value: new Color("#A94AFF") },
      u_TimeMultiplier: { value: 6 },
      u_Float: { value: 0.1 },
      u_Float1: { value: 0.4 },
      u_power: { value: 5 },
    },
  };
  material.defines = { ...(material.defines ?? {}), DDB_BLACK_HOLE: "" };
  material.map = null;
  material.transparent = false;
  material.depthWrite = true;
  material.opacity = 1;
  material.side = 0;
  return material;
}

function patchBlackHoleShader(shader, ddb, time) {
  Object.assign(shader.uniforms, ddb.blackHole, { iGlobalTime: time });
  shader.vertexShader = shader.vertexShader
    .replace("void main() {", "varying vec3 vDdbFresnelDir;\nvarying vec3 vDdbWorldPos;\nvoid main() {")
    .replace("#include <project_vertex>", `#include <project_vertex>
  vDdbWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vDdbFresnelDir = normalize(mat3(modelMatrix) * transformed);`);
  shader.fragmentShader = shader.fragmentShader
    .replace("void main() {", `uniform vec3 u_Color;
uniform float u_TimeMultiplier;
uniform float iGlobalTime;
uniform float u_Float;
uniform float u_Float1;
uniform float u_power;
varying vec3 vDdbFresnelDir;
varying vec3 vDdbWorldPos;
void main() {`)
    .replace("vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;", `vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
  {
    vec3 viewW = normalize(cameraPosition - vDdbWorldPos);
    float bias = sin(u_TimeMultiplier * iGlobalTime) * u_Float + u_Float1;
    float fresnel = clamp(pow(bias + abs(dot(viewW, normalize(vDdbFresnelDir))), u_power), 0.0, 1.0);
    outgoingLight = u_Color * (1.0 - fresnel);
  }`);
}

// Not dissolving: below any texture value.
const DISSOLVE_OFF = { value: -1 };

/**
 * DDB's removal dissolve on a die: its dissolving materials get their own copy (own(mesh)) whose
 * value rises from 0 at 1 per second (DDB: 3 s, everything is gone after about one).
 */
export function startDissolve(dicemesh, own, addTick) {
  if (!TUNING.dissolve) return;
  const value = { value: 0 };
  const meshes = [];
  dicemesh.traverse((o) => {
    if (!o.isMesh || o.material?.defines?.DDB_DISSOLVE === undefined) return;
    setDdbUniform(own(o), "dissolve", "ddbDissolve", value);
    meshes.push(o);
  });
  if (!meshes.length) return;
  // The noise maps run 0..1: the die is gone after about a second (DDB ramps on to 3).
  markBusy(dicemesh, 1.1);
  // DSN's first delta after an idle spell is the whole idle time: capped per frame.
  addTick(dicemesh, (delta) => {
    value.value += Math.min(delta, 0.05);
    // The shadow pass draws the whole die: half dissolved, its shadow goes.
    if (value.value > 0.5) for (const o of meshes) o.castShadow = false;
    return value.value < 3;
  });
}

/**
 * DDB's liquid wobble: the surface tilts with the die's movement and settles back (DDB's tray,
 * per die, every frame). Each die's liquid gets its own material (own(mesh), effects.mjs);
 * addTick(dicemesh, fn) drives it, stopping once the wobble has died down.
 */
export function startLiquidWobble(dicemesh, own, addTick) {
  const wobbles = [];
  dicemesh.traverse((o) => {
    if (!o.isMesh || !o.material?.userData?.ddb?.liquid) return;
    const m = own(o);
    setDdbUniform(m, "wobbleX", "u_WobbleX", { value: 0 });
    setDdbUniform(m, "wobbleZ", "u_WobbleZ", { value: 0 });
    wobbles.push({ ddb: m.userData.ddb, world: o });
  });
  if (!wobbles.length) return;
  const Vector3 = dicemesh.position.constructor;
  const maxWobble = 0.01, wobbleSpeed = 1, recovery = 2;
  const pos = new Vector3(), lastPos = dicemesh.getWorldPosition(new Vector3());
  const lastRot = dicemesh.rotation.toArray().slice(0, 3);
  // Ends once the die has moved and the wobble has died down (it waits still while DSN simulates
  // the throw), or after a minute whatever happens.
  let time = 0, addX = 0, addZ = 0, quiet = 0, moved = false;
  addTick(dicemesh, (delta) => {
    if (!(delta > 0)) return true;
    time += delta;
    addX += (0 - addX) * Math.min(1, delta * recovery);
    addZ += (0 - addZ) * Math.min(1, delta * recovery);
    const pulse = 2 * Math.PI * wobbleSpeed * time;
    for (const w of wobbles) {
      w.ddb.wobbleX.value = addX * Math.sin(pulse);
      w.ddb.wobbleZ.value = addZ * Math.sin(pulse);
    }
    // Velocity in DDB world units per second (DDB's dice are DDB_DIE_SIZE units per model unit).
    dicemesh.getWorldPosition(pos);
    const e = wobbles[0].world.matrixWorld.elements;
    const perDdb = (Math.hypot(e[0], e[1], e[2]) * DDB_TO_DSN_SCALE) / dieSize(dicemesh.notation?.type);
    const v = lastPos.clone().sub(pos).divideScalar(delta * perDdb);
    const rot = dicemesh.rotation.toArray().slice(0, 3);
    const clamp = (x) => Math.max(-maxWobble, Math.min(maxWobble, x));
    // DDB's frame is z up: its x and y are DSN's x and -z.
    addX += clamp((v.x + (rot[2] - lastRot[2]) * 0.2) * maxWobble);
    addZ += clamp((-v.z + (rot[0] - lastRot[0]) * 0.2) * maxWobble);
    lastPos.copy(pos);
    lastRot.splice(0, 3, ...rot);
    if (v.length() > 0.5) moved = true;
    quiet = Math.abs(addX) + Math.abs(addZ) < 1e-4 ? quiet + delta : 0;
    return time < 60 && !(moved && quiet > 1);
  });
}

// Babylon's SimplexPerlin3D node block (as DDB's LiquidMaterial).
const LIQUID_SIMPLEX = /* glsl */ `
float ddbSimplexPerlin3D(vec3 source) {
  const float SKEWFACTOR = 1.0 / 3.0;
  const float UNSKEWFACTOR = 1.0 / 6.0;
  const float SIMPLEX_CORNER_POS = 0.5;
  const float SIMPLEX_TETRAHADRON_HEIGHT = 0.70710678118654752440084436210485;
  vec3 P = source;
  P.x = P.x == 0. && P.y == 0. && P.z == 0. ? 0.00001 : P.x;
  P *= SIMPLEX_TETRAHADRON_HEIGHT;
  vec3 Pi = floor(P + dot(P, vec3(SKEWFACTOR)));
  vec3 x0 = P - Pi + dot(Pi, vec3(UNSKEWFACTOR));
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 Pi_1 = min(g.xyz, l.zxy);
  vec3 Pi_2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - Pi_1 + UNSKEWFACTOR;
  vec3 x2 = x0 - Pi_2 + SKEWFACTOR;
  vec3 x3 = x0 - SIMPLEX_CORNER_POS;
  vec4 v1234_x = vec4(x0.x, x1.x, x2.x, x3.x);
  vec4 v1234_y = vec4(x0.y, x1.y, x2.y, x3.y);
  vec4 v1234_z = vec4(x0.z, x1.z, x2.z, x3.z);
  Pi = Pi.xyz - floor(Pi.xyz * (1.0 / 69.0)) * 69.0;
  vec3 Pi_inc1 = step(Pi, vec3(69.0 - 1.5)) * (Pi + 1.0);
  vec4 Pt = vec4(Pi.xy, Pi_inc1.xy) + vec2(50.0, 161.0).xyxy;
  Pt *= Pt;
  vec4 V1xy_V2xy = mix(Pt.xyxy, Pt.zwzw, vec4(Pi_1.xy, Pi_2.xy));
  Pt = vec4(Pt.x, V1xy_V2xy.xz, Pt.z) * vec4(Pt.y, V1xy_V2xy.yw, Pt.w);
  const vec3 SOMELARGEFLOATS = vec3(635.298681, 682.357502, 668.926525);
  const vec3 ZINC = vec3(48.500388, 65.294118, 63.934599);
  vec3 lowz_mods = vec3(1.0 / (SOMELARGEFLOATS.xyz + Pi.zzz * ZINC.xyz));
  vec3 highz_mods = vec3(1.0 / (SOMELARGEFLOATS.xyz + Pi_inc1.zzz * ZINC.xyz));
  Pi_1 = (Pi_1.z < 0.5) ? lowz_mods : highz_mods;
  Pi_2 = (Pi_2.z < 0.5) ? lowz_mods : highz_mods;
  vec4 hash_0 = fract(Pt * vec4(lowz_mods.x, Pi_1.x, Pi_2.x, highz_mods.x)) - 0.49999;
  vec4 hash_1 = fract(Pt * vec4(lowz_mods.y, Pi_1.y, Pi_2.y, highz_mods.y)) - 0.49999;
  vec4 hash_2 = fract(Pt * vec4(lowz_mods.z, Pi_1.z, Pi_2.z, highz_mods.z)) - 0.49999;
  vec4 grad_results = inversesqrt(hash_0 * hash_0 + hash_1 * hash_1 + hash_2 * hash_2) * (hash_0 * v1234_x + hash_1 * v1234_y + hash_2 * v1234_z);
  const float FINAL_NORMALIZATION = 37.837227241611314102871574478976;
  vec4 kernel_weights = v1234_x * v1234_x + v1234_y * v1234_y + v1234_z * v1234_z;
  kernel_weights = max(0.5 - kernel_weights, vec4(0.));
  kernel_weights = kernel_weights * kernel_weights * kernel_weights;
  return dot(kernel_weights, grad_results) * FINAL_NORMALIZATION;
}`;

// A DDB custom fragment shader (custom-shader.mjs) draws this mesh: unlit, its own colour.
function applyCustomMaterial(material, info, bank) {
  const dieType = parseInt(String(info.die).slice(1)) || 20;
  // lastEvent 2 (rolled): the face toward the camera lights its number, as DDB does once a die
  // settles. Not for d4s, whose test (view position y > 2) means nothing in DSN's scene.
  const uniforms = shaderUniforms(material, info.custom, bank, { dieType, lastEvent: dieType === 4 ? 0 : 2 });
  material.userData.ddb = { custom: info.custom, customUniforms: uniforms };
  material.defines = { ...(material.defines ?? {}), DDB_CUSTOM: "" };
  return material;
}

// Uniforms for an adapted DDB shader: manifest colours and textures, plus the values DDB's code
// drives (`driven`: dieType, dieValue, lastEvent...; iGlobalTime is added at compile, DSN's time).
function shaderUniforms(material, spec, bank, driven = {}) {
  const Color = material.color.constructor;
  const uniforms = {};
  for (const u of spec.uniforms) {
    if (u.name === "iGlobalTime") continue;
    let value;
    if (u.type === "sampler2D") value = null;
    else if (u.name in driven) value = driven[u.name];
    else if (u.type === "vec3" && typeof u.value === "string") value = new Color().setRGB(...hexRgb(u.value));
    else value = typeof u.value === "number" ? u.value : 0;
    uniforms[u.glslName] = { value };
    if (u.type === "sampler2D" && u.value) {
      bank.get(u.value).then((tex) => {
        uniforms[u.glslName].value = tex;
        material.needsUpdate = true;
      }).catch((err) => log.error(`shader texture ${u.value}`, err));
    }
  }
  return uniforms;
}

// Shader code for an adapted DDB shader: its uniform declarations and its function.
const shaderCode = (spec) => `${spec.uniforms.map((u) => `uniform ${u.type} ${u.glslName};`).join("\n")}\n${spec.code}`;
const timeUniform = (spec) => spec.uniforms.find((u) => u.name === "iGlobalTime")?.glslName;

/**
 * The result face's object-space normal for the top-face number glow (d4: the up direction, as
 * its value is read with that face down), from the die's collider. Null when unknown.
 */
export function resultTop(shape, type, value) {
  if (!shape?.faceInfo || !value) return null;
  const face = type === "d100" ? (value >= 10 ? value / 10 : value) || 10 : value;
  const f = shape.faceInfo.find((fi) => fi.value === face);
  if (!f) return null;
  const n = f.normal, l = Math.hypot(...n) || 1;
  return type === "d4" ? n.map((x) => -x / l) : n.map((x) => x / l);
}

/**
 * A settled die tells its procedural textures the result (Rime thaws the rolled number): the
 * die's meshes get their own material copy (via `own`, effects.mjs) with its own uniforms.
 */
export function setDieResult(dicemesh, value, own, top = null) {
  dicemesh.traverse((o) => {
    // DDB-style numbers: this die's own event, time and result face (the top-face glow).
    const numbers = o.isMesh && o.material?.defines?.DDB_NUMBERS_DDB !== undefined && top;
    if (numbers) {
      const m = own(o);
      setDdbUniform(m, "numberEvent", "ddbNumberEvent", { value: 2 });
      setDdbUniform(m, "numberEventTime", "ddbNumberEventTime", { value: game.dice3d?.uniforms?.time?.value ?? 0 });
      setDdbUniform(m, "numberTop", "ddbNumberTop", { value: top });
    }
    const pe = o.isMesh && o.material?.userData?.ddb?.procUniforms;
    if (!pe) return;
    const m = own(o);
    // Own copies of the driven values only: textures and colours stay shared (a texture still
    // loading when the die settles must still arrive).
    const ddb = { ...m.userData.ddb, procUniforms: { ...pe } };
    const set = (name, v) => {
      const key = Object.keys(pe).find((k) => k.endsWith(`_${name}`));
      if (key) ddb.procUniforms[key] = { value: v };
    };
    const type = dicemesh.notation?.type;
    set("dieValue", type === "d100" ? (value / 10 || 10) : value);
    set("lastEvent", 2);
    set("lastEventTime", game.dice3d?.uniforms?.time?.value ?? 0);
    m.userData = { ...m.userData, ddb };
    m.needsUpdate = true;
  });
}

const LINEAR = "srgb-linear"; // three's LinearSRGBColorSpace (DSN does not export three)
// Hex colour as raw 0..1 channels (Babylon's Color3.FromHexString, no colour space conversion).
const hexRgb = (hex) =>
  [1, 3, 5].map(
    (i) =>
      parseInt(
        hex
          .replace("#", "")
          .padEnd(6, "0")
          .slice(i - 1, i + 1),
        16,
      ) / 255,
  );

// Number atlases are mostly background. Most are dark glyphs on white, some (Archmage's Favor) light
// glyphs on black: a mean luminance below one half means the mask needs inverting.
const polarity = new WeakMap();
function darkBackground(image) {
  if (!image) return false;
  if (polarity.has(image)) return polarity.get(image);
  let dark = false;
  try {
    const c =
      typeof OffscreenCanvas !== "undefined"
        ? new OffscreenCanvas(32, 32)
        : Object.assign(document.createElement("canvas"), { width: 32, height: 32 });
    const g = c.getContext("2d");
    g.drawImage(image, 0, 0, 32, 32);
    const d = g.getImageData(0, 0, 32, 32).data;
    let sum = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3] / 255;
      sum += ((0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255) * a + (1 - a); // transparent = background
      n++;
    }
    dark = sum / n < 0.5;
  } catch { /* unreadable image: keep the usual polarity */ }
  polarity.set(image, dark);
  return dark;
}

// The light swap's uniforms (TUNING.ddbLights), shared by every DDB material. World directions
// toward the light; colours are three's (colour x intensity, linear).
export const LIGHTS = {
  ddbAmbient: { value: [1, 1, 1] },
  ddbSunDir: { value: normalise([10, 20, -10]) }, // DDB's (10, 10, 20), z up -> DSN's y up, -z screen up
  ddbSunColor: { value: [1, 1, 1] },
  dsnHemiSky: { value: [0, 0, 0] },
  dsnHemiGround: { value: [0, 0, 0] },
  dsnHemiDir: { value: [0, 1, 0] },
  dsnSunDir: { value: [0, 1, 0] },
  dsnSunColor: { value: [0, 0, 0] },
};
function normalise(v) {
  const l = Math.hypot(...v) || 1;
  return v.map((x) => x / l);
}

/** Reads DSN's hemisphere and directional lights (they change with the canvas size and settings). */
export function syncLights(diceScene) {
  const hemi = diceScene?.light_amb, sun = diceScene?.light;
  const rgb = (c, k) => (c ? [c.r * k, c.g * k, c.b * k] : [0, 0, 0]);
  LIGHTS.dsnHemiSky.value = hemi?.isHemisphereLight ? rgb(hemi.color, hemi.intensity) : [0, 0, 0];
  LIGHTS.dsnHemiGround.value = hemi?.isHemisphereLight ? rgb(hemi.groundColor, hemi.intensity) : [0, 0, 0];
  if (hemi) LIGHTS.dsnHemiDir.value = normalise(hemi.position.toArray());
  if (sun?.isDirectionalLight) {
    LIGHTS.dsnSunColor.value = rgb(sun.color, sun.intensity);
    LIGHTS.dsnSunDir.value = normalise(sun.position.toArray().map((x, i) => x - sun.target.position.toArray()[i]));
  } else LIGHTS.dsnSunColor.value = [0, 0, 0];
}

// TUNING.emissiveBoost and bloomLevel as uniforms shared by every DDB material, so they can be
// changed live.
export const EMISSIVE_BOOST = { value: TUNING.emissiveBoost ? 1 : 0 };
export const BLOOM_LEVEL = { value: TUNING.bloomLevel };

/**
 * Gives a material's DDB uniform a new value object: in userData.ddb (read when the material
 * compiles) and, once it has compiled, in its live shader uniforms (three reads a material's
 * uniforms from onBeforeCompile once; later userData changes alone would not reach the GPU).
 * name: the key in userData.ddb; uniform: the shader uniform's name.
 */
export function setDdbUniform(material, name, uniform, obj) {
  material.userData = { ...material.userData, ddb: { ...material.userData.ddb, [name]: obj } };
  const live = material.userData.ddbUniforms;
  if (live) live[uniform] = obj;
}

// The die geometry's units per DDB model unit: DSN's dice are scaled by DDB_TO_DSN_SCALE
// (model-prep.mjs). Another renderer gives its own as userData.ddb.modelScale.
const DSN_MODEL_SCALE = { value: DDB_TO_DSN_SCALE };

/**
 * DSN beforeShaderCompile callback: (shader, material) for this system's dice. userData.ddb may
 * carry modelScale and time uniforms for a renderer other than DSN (polyhedron-shader.mjs).
 */
export function patchShader(shader, material) {
  const ddb = material.userData.ddb;
  if (!ddb) return;
  material.userData.ddbUniforms = shader.uniforms; // per material (three clones them), see setDdbUniform
  const time = ddb.time ?? game.dice3d?.uniforms?.time ?? { value: 0 };
  if (ddb.liquid) return patchLiquidShader(shader, ddb, time);
  if (ddb.blackHole) return patchBlackHoleShader(shader, ddb, time);
  if (ddb.spinny) return patchSpinnyShader(shader, ddb, time);
  if (ddb.sanguine) return patchSanguineShader(shader, ddb, time, material);
  if (ddb.mist) return patchMistShader(shader, ddb, time, material);
  if (ddb.node) return patchNodeShader(shader, ddb, time);
  if (ddb.custom) return patchCustomShader(shader, ddb, time);
  Object.assign(shader.uniforms, standardUniforms(ddb, time));
  if (ddb.procEmissive) {
    Object.assign(shader.uniforms, ddb.procUniforms);
    if (timeUniform(ddb.procEmissive)) shader.uniforms[timeUniform(ddb.procEmissive)] = time;
  }
  shader.vertexShader = applyPatches(shader.vertexShader, STANDARD_VERTEX);
  shader.fragmentShader = applyPatches(shader.fragmentShader, standardFragment(ddb));
  if (TUNING.bloom) shader.fragmentShader = shader.fragmentShader.replace(DSN_BLOOM, ddbBloom());
  // A three or DSN change can move an anchor; say so rather than silently drop a feature.
  for (const [define, marker] of PATCH_MARKERS) {
    if (material.defines?.[define] === undefined) continue;
    if (!shader.fragmentShader.includes(marker) && !shader.vertexShader.includes(marker)) log.warn(`shader patch for ${define} did not apply (${material.name})`);
  }
}

/** The standard path's uniforms: userData.ddb's values, the shared lights and boosts, and time. */
function standardUniforms(ddb, time) {
  return {
    ddbNumberColor: ddb.numberColor,
    ddbNumberFill: ddb.numberFill,
    ddbNumberOutline: ddb.numberOutline,
    ddbNumberOutlineTexels: ddb.numberOutlineTexels,
    ddbNumberOutlineColor: ddb.numberOutlineColor,
    ddbNumberGlow: ddb.numberGlow,
    ddbNumberMap: ddb.numberMap,
    ddbNumberInvert: ddb.numberInvert,
    ddbMarbleMap: ddb.marbleMap,
    ddbMarbleAmplitude: ddb.marbleAmplitude,
    ddbMarbleNoise: ddb.marbleNoise,
    ddbMarbleDdbZoom: ddb.marbleDdbZoom,
    ddbMarbleDdbTiming: ddb.marbleDdbTiming,
    ddbDieType: ddb.dieType,
    ddbDissolveMap: ddb.dissolveMap,
    ddbDissolve: ddb.dissolve,
    ddbTime: time,
    ddbGlitterNoise: ddb.glitterNoise,
    ddbGlitterPattern: ddb.glitterPattern,
    ddbGlitterScale: ddb.glitterScale,
    ddbEmissiveBoost: EMISSIVE_BOOST,
    ddbBloomLevel: BLOOM_LEVEL,
    ...LIGHTS,
    ddbNumberDdbColor: ddb.numberDdbColor,
    ddbNumberDdbHighlight: ddb.numberDdbHighlight,
    ddbNumberBump: ddb.numberBump,
    ddbNumberMode: ddb.numberMode,
    ddbNumberD4: ddb.numberD4,
    ddbDieSize: ddb.dieSize,
    ddbNumberEvent: ddb.numberEvent,
    ddbNumberEventTime: ddb.numberEventTime,
    ddbNumberTop: ddb.numberTop,
    ddbModelScale: ddb.modelScale ?? DSN_MODEL_SCALE,
  };
}

/** Replaces each [anchor, code] pair's first anchor in a shader source, in order. */
const applyPatches = (source, patches) =>
  patches.reduce((code, [anchor, patch]) => code.replace(anchor, patch), source);

// The standard path's vertex shader: DDB's model-space position, normal and UV, and its world scale.
const STANDARD_VERTEX = [
  ["void main() {", /* glsl */ `
varying vec2 vDdbUv;
varying vec3 vDdbPos;
varying vec3 vDdbNormalObj;
varying float vDdbWorldScale;
varying vec3 vDdbWorldPos;
uniform float ddbDieSize;
uniform float ddbModelScale;
void main() {`],
  ["#include <beginnormal_vertex>", /* glsl */ `#include <beginnormal_vertex>
  vDdbNormalObj = objectNormal;
  // Our world units per DDB world unit (DDB's dice are ddbDieSize world units per model unit).
  vDdbWorldScale = length(modelMatrix[0].xyz) * ddbModelScale / ddbDieSize;`],
  ["#include <begin_vertex>", /* glsl */ `#include <begin_vertex>
  vDdbUv = uv;
  vDdbWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vDdbPos = position / ddbModelScale; // back to DDB model units`],
];

/** The standard path's fragment patches, in the order they are applied. */
function standardFragment(ddb) {
  return [
    ["void main() {", fragmentHeader(ddb)],
    ["#include <map_fragment>", surfaceFragment()],
    ["#include <normal_fragment_maps>", NUMBER_BUMP_FRAGMENT],
    ["#include <metalnessmap_fragment>", numberMetalnessFragment()],
    ["#include <emissivemap_fragment>", EMISSIVE_FRAGMENT],
    ["#include <lights_fragment_end>", LIGHTS_FRAGMENT],
    // Before transmission, as DDB's tray. Anchored on the totalSpecular line: DSN inlines the
    // transmission chunk for glTF dice (modelScaleShaderFragment), so its #include is gone there.
    ["vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;", FLAT_NUMBERS_FRAGMENT],
    // DSN scales attenuationDistance by its glTF container scale; scaleAttenuation already sets it
    // for the mesh's whole world scale.
    [
      "material.attenuationDistance = attenuationDistance * ( dsnModelScale > 0.0 ? dsnModelScale : 1.0 );",
      "material.attenuationDistance = attenuationDistance;",
    ],
    ["#include <premultiplied_alpha_fragment>", GLITTER_FRAGMENT],
    // DDB's tray reads the opacity texture's alpha channel, not three's green (Bigby's and Icy
    // Throne's runes and numbers are black, with the shape in alpha only).
    [
      "#include <alphamap_fragment>",
      /* glsl */ `#ifdef USE_ALPHAMAP
  diffuseColor.a *= texture2D(alphaMap, vAlphaMapUv).a;
#endif`,
    ],
  ];
}

/** Declarations (varyings, uniforms, the number atlas helpers, any procedural emissive code) and main's locals. */
const fragmentHeader = (ddb) => /* glsl */ `
varying vec2 vDdbUv;
varying vec3 vDdbPos;
varying vec3 vDdbNormalObj;
varying float vDdbWorldScale;
varying vec3 vDdbWorldPos;
uniform vec3 ddbNumberDdbColor;
uniform vec3 ddbNumberDdbHighlight;
uniform float ddbNumberBump;
uniform float ddbNumberMode;
uniform float ddbNumberD4;
uniform float ddbDieSize;
uniform float ddbNumberEvent;
uniform float ddbNumberEventTime;
uniform vec3 ddbNumberTop;
uniform float ddbEmissiveBoost;
uniform float ddbBloomLevel;
uniform vec3 ddbAmbient;
uniform vec3 ddbSunDir;
uniform vec3 ddbSunColor;
uniform vec3 dsnHemiSky;
uniform vec3 dsnHemiGround;
uniform vec3 dsnHemiDir;
uniform vec3 dsnSunDir;
uniform vec3 dsnSunColor;
uniform sampler2D ddbGlitterNoise;
uniform sampler2D ddbGlitterPattern;
uniform float ddbGlitterScale;
uniform vec3 ddbNumberColor;
uniform vec3 ddbNumberFill;
uniform float ddbNumberOutline;
uniform float ddbNumberOutlineTexels;
uniform vec3 ddbNumberOutlineColor;
uniform float ddbNumberGlow;
uniform sampler2D ddbNumberMap;
uniform float ddbNumberInvert;
${ddb.procEmissive ? shaderCode(ddb.procEmissive) : ""}
#ifdef DDB_PROC_EMISSIVE_COLOR
uniform vec3 ddbProcEmissiveColor;
#endif
uniform sampler2D ddbMarbleMap;
uniform float ddbMarbleAmplitude;
uniform sampler2D ddbMarbleNoise;
uniform float ddbMarbleDdbZoom;
uniform float ddbMarbleDdbTiming;
uniform float ddbDieType;
uniform sampler2D ddbDissolveMap;
uniform float ddbDissolve;
uniform float ddbTime;
float ddbCoverage(vec2 uv) {
  vec4 n = texture2D(ddbNumberMap, uv);
  float l = dot(n.rgb, ${LUMA});
  return mix(1.0 - l, l, ddbNumberInvert) * n.a;
}
// DDB's number atlas: glyph = 1 - red, alpha = 1 - blue (light-on-dark atlases inverted).
vec2 ddbNumSample(vec2 uv) {
  vec3 t = texture2D(ddbNumberMap, uv).rgb;
  t = mix(1.0 - t, t, ddbNumberInvert);
  return vec2(t.r, t.b);
}
// three's perturbNormalArb (Morten Mikkelsen's bump mapping), on a height gradient.
vec3 ddbPerturb(vec3 surfPos, vec3 n, vec2 dHdxy) {
  vec3 sx = dFdx(surfPos), sy = dFdy(surfPos);
  vec3 r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1) * (float(gl_FrontFacing) * 2.0 - 1.0);
  vec3 grad = sign(det) * (dHdxy.x * r1 + dHdxy.y * r2);
  return normalize(abs(det) * n - grad);
}
void main() {
  float ddbMask = 0.0;
  float ddbOutlineMask = 0.0;
  vec3 ddbFill = ddbNumberColor;
  vec4 ddbNum = vec4(0.0);`;

/** Dissolve, marble and number colour, after the diffuse map (the TUNING values are read per compile). */
const surfaceFragment = () => /* glsl */ `#include <map_fragment>
#ifdef DDB_DISSOLVE
  if (texture2D(ddbDissolveMap, vDdbUv).x - ddbDissolve < 0.0) discard; // DDB's removal dissolve
#endif
#ifdef DDB_MARBLE_DDB
  {
    // DDB's tray marble (domain warp through the dissolve texture), its colour replacing the
    // diffuse colour.
    vec3 pos = vDdbPos.xzy;
    vec2 coords = mix(pos.xy, pos.zx, pos.z) * ddbMarbleDdbZoom;
    float amp = ddbMarbleAmplitude, warp = 0.0;
    vec2 nc = coords + ddbDieType;
    for (int k = 0; k < 20; k++) {
      nc += ddbTime * ddbMarbleDdbTiming;
      warp += amp * texture2D(ddbMarbleNoise, nc).r;
      amp *= ddbMarbleAmplitude;
      nc *= 2.0;
    }
    diffuseColor.rgb = texture2D(ddbMarbleMap, vec2(coords.x, coords.y + warp)).rgb;
  }
#endif
#if defined(DDB_NUMBERS_TEXTURE)
  {
    // Glyph coverage, plus a dilated copy (8 taps) for the dark outline DDB draws round numbers.
    ddbMask = ddbCoverage(vDdbUv);
    ddbFill = ddbNumberFill;
    if (ddbNumberOutline > 0.0) {
      vec2 px = ddbNumberOutlineTexels / vec2(textureSize(ddbNumberMap, 0));
      float grown = ddbMask;
      for (int k = 0; k < 8; k++) {
        float a = float(k) * 0.7853982;
        grown = max(grown, ddbCoverage(vDdbUv + px * vec2(cos(a), sin(a))));
      }
      ddbOutlineMask = (grown - ddbMask) * ddbNumberOutline;
    }
  }
#elif defined(DDB_NUMBERS_DDB)
  if (gl_FrontFacing) {
    // As DDB's tray: after a roll the result face's numbers glow toward the highlight colour,
    // pulsing (numbersMode 1) or fading in (2). d4: the corner above DDB's 0.35 world-unit cut.
    float glow = 0.0;
    if (ddbNumberEvent >= 2.0) {
      if (ddbNumberD4 > 0.5) glow = dot(vDdbPos, ddbNumberTop) * ddbDieSize > 0.35 ? 1.0 : 0.0;
      else glow = dot(normalize(ddbNumberTop), normalize(vDdbNormalObj)) > 0.99 ? 1.0 : 0.0;
      if (ddbNumberMode < 1.5) glow *= 0.5 + 0.5 * sin(1.5 * ddbTime);
      else glow *= 1.0 - exp(-pow((ddbTime - ddbNumberEventTime) / 2.0, 4.0));
    }
    vec2 g = ddbNumSample(vDdbUv);
    ddbNum = vec4(g.x * mix(ddbNumberDdbColor, ddbNumberDdbHighlight, glow), g.y);
    ddbMask = ddbNum.a > 0.1 ? 1.0 : 0.0;
  }
#elif defined(DDB_NUMBERS_NORMAL) && defined(USE_NORMALMAP)
  {
    vec2 nxy = texture2D(normalMap, vDdbUv).xy * 2.0 - 1.0;
    ddbMask = ${TUNING.normalNumberTint.toFixed(3)} * smoothstep(${TUNING.normalMaskLow.toFixed(3)}, ${TUNING.normalMaskHigh.toFixed(3)}, length(nxy));
  }
#endif
#ifndef DDB_NUMBERS_DDB
  diffuseColor.rgb = mix(diffuseColor.rgb, ddbNumberOutlineColor, ddbOutlineMask);
  diffuseColor.rgb = mix(diffuseColor.rgb, ddbFill, ddbMask);
  diffuseColor.a = max(diffuseColor.a, max(ddbMask, ddbOutlineMask)); // numbers stay solid on clear bodies
#endif`;

// DDB's number atlas as a bump on the normal.
const NUMBER_BUMP_FRAGMENT = /* glsl */ `#include <normal_fragment_maps>
#ifdef DDB_NUMBERS_DDB
  if (ddbNumberBump != 0.0) {
    // DDB bumps the atlas (height = glyph) into the normal, in world units; ours are
    // vDdbWorldScale times larger.
    vec2 dx = dFdx(vDdbUv), dy = dFdy(vDdbUv);
    float h = ddbNumSample(vDdbUv).x;
    vec2 dH = ddbNumberBump * vDdbWorldScale * vec2(ddbNumSample(vDdbUv + dx).x - h, ddbNumSample(vDdbUv + dy).x - h);
    normal = ddbPerturb(-vViewPosition, normal, dH);
  }
#endif`;

/** Painted numbers' metalness and roughness (TUNING.numberRoughness, read per compile). */
const numberMetalnessFragment = () => /* glsl */ `#include <metalnessmap_fragment>
#ifdef DDB_NUMBERS_TEXTURE
  // Painted numbers are not metal (DDB draws them light on a metallic body: Beyond, Frostmaiden).
  metalnessFactor *= 1.0 - ddbMask;
  roughnessFactor = mix(roughnessFactor, ${TUNING.numberRoughness.toFixed(3)}, ddbMask);
#endif`;

// The emissive boost, procedural emissive and number glow.
const EMISSIVE_FRAGMENT = /* glsl */ `#include <emissivemap_fragment>
#ifdef DDB_EMISSIVE_BOOST
  {
    // As DDB's tray: emissive light (texture x colour x intensity) is lifted so its bloom catches
    // it. Faint emissive (peak channel under 0.02) is left alone; from there to 0.42 the gain eases
    // from up to 5x toward the gain that brings luminance to 1 (never below 1, at most 64).
    float peak = max(totalEmissiveRadiance.r, max(totalEmissiveRadiance.g, totalEmissiveRadiance.b));
    float on = smoothstep(0.02, 0.42, peak);
    float toOne = clamp(1.0 / max(dot(totalEmissiveRadiance, ${LUMA}), 1e-4), 1.0, 64.0);
    totalEmissiveRadiance *= mix(1.0, mix(1.0 + 4.0 * on, toOne, on), on * ddbEmissiveBoost);
  }
#endif
#ifdef DDB_PROC_EMISSIVE
  {
    // DDB's procedural emissive texture, computed here (Babylon: emissive colour x texture).
    vec4 pe = vec4(0.0);
    ddbPEMain(pe, normal, vec3(0.0));
#ifdef DDB_PROC_EMISSIVE_COLOR
    totalEmissiveRadiance = ddbProcEmissiveColor; // kept out of the material's emissive (Polyhedron)
#endif
    totalEmissiveRadiance *= pow(max(pe.rgb, 0.0), vec3(2.2)); // a gamma-space texture to Babylon
  }
#endif
  totalEmissiveRadiance += ddbNumberColor * ddbMask * ddbNumberGlow;`;

// DDB's lights in place of DSN's.
const LIGHTS_FRAGMENT = /* glsl */ `
#ifdef DDB_LIGHTS
  {
    // DDB's ambient and sun in, DSN's hemisphere and sun out, through the material's own BRDF.
    vec3 hemiDir = normalize((viewMatrix * vec4(dsnHemiDir, 0.0)).xyz);
    irradiance += ddbAmbient - mix(dsnHemiGround, dsnHemiSky, 0.5 * dot(geometryNormal, hemiDir) + 0.5);
    IncidentLight ddbLight;
    ddbLight.visible = true;
    ddbLight.direction = normalize((viewMatrix * vec4(ddbSunDir, 0.0)).xyz);
    ddbLight.color = ddbSunColor;
    RE_Direct(ddbLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
    ddbLight.direction = normalize((viewMatrix * vec4(dsnSunDir, 0.0)).xyz);
    ddbLight.color = -dsnSunColor;
    RE_Direct(ddbLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
  }
#endif
#include <lights_fragment_end>`;

const FLAT_NUMBERS_FRAGMENT = /* glsl */ `vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
#ifdef DDB_NUMBERS_DDB
  // DDB's tray: numbers are their flat colour, without lighting or reflections.
  if (ddbNum.a > 0.1) {
    totalSpecular = vec3(0.0);
    totalDiffuse = ddbNum.rgb * ddbNum.a;
  }
#endif`;

const GLITTER_FRAGMENT = /* glsl */ `#include <premultiplied_alpha_fragment>
#ifdef DDB_GLITTER_DDB
  {
    // DDB's tray glitter, after alpha. DDB's tangent frame is object space while its view
    // direction is world space; kept so. The frame here comes from screen derivatives of the
    // object position and UV (DDB: computed tangents), the same plane up to rounding.
    vec3 dpx = dFdx(vDdbPos), dpy = dFdy(vDdbPos);
    vec2 dux = dFdx(vDdbUv), duy = dFdy(vDdbUv);
    vec3 vn = normalize(vDdbNormalObj);
    vec3 tan = normalize(dpx * duy.y - dpy * dux.y);
    tan = normalize(tan - vn * dot(vn, tan));
    mat3 tbn = mat3(tan, normalize(cross(tan, vn)), vn);
    vec2 gc = vDdbUv * ddbGlitterScale;
    vec3 viewW = normalize(cameraPosition - vDdbWorldPos);
    vec3 viewT = transpose(tbn) * viewW;
    // Full resolution: on a die drawn small (Polyhedron's) a mipmap averages the noise to grey,
    // which no flake survives; unfiltered, the flakes twinkle as the die turns.
    float height = textureLod(ddbGlitterNoise, gc, 0.0).r;
    vec3 gn = textureLod(ddbGlitterNoise, gc - viewT.xy * height, 0.0).rgb - 0.5;
    if (length(gn) > 0.1) {
      gn = normalize(gn);
      vec3 r = normalize(reflect(-vDdbWorldPos, gn));
      float refl = max(0.0, dot(viewW, r));
      refl *= refl;
      gl_FragColor.rgb += (1.0 - height) * refl * textureLod(ddbGlitterPattern, gc, 0.0).rgb;
    }
  }
#endif`;

// One line each patch leaves in the shader, per feature define.
const PATCH_MARKERS = [
  ["DDB_DISSOLVE", "DDB's removal dissolve"],
  ["DDB_LIGHTS", "ddbLight.color = ddbSunColor;"],
  ["DDB_NUMBERS_DDB", "totalDiffuse = ddbNum.rgb * ddbNum.a;"],
  ["DDB_NUMBERS_DDB", "normal = ddbPerturb("],
  ["DDB_NUMBERS_DDB", "vDdbNormalObj = objectNormal;"],
  ["DDB_MARBLE_DDB", "warp += amp * texture2D(ddbMarbleNoise, nc).r;"],
  ["DDB_GLITTER_DDB", "gl_FragColor.rgb += (1.0 - height) * refl"],
  ["DDB_EMISSIVE_BOOST", "on * ddbEmissiveBoost"],
];

// DSN's glow pass (realistic lighting with its "glow" setting) redraws the dice with
// globalBloom = 1 and blooms what they output; its own shader outputs the emissive light of
// emissive-mapped materials only. DDB's tray instead blooms every pixel brighter than 0.99 after
// holding non-emissive light just under 0.99, so only emissive light (boosted, plus glitter) can
// pass. Our callback runs after DSN's, so its block is swapped for that.
const DSN_BLOOM = /if \(globalBloom > 0\.5\) \{[\s\S]*?#endif\s*\}/;
const ddbBloom = () => /* glsl */ `if (globalBloom > 0.5) {
  vec3 ddbLit = min(max(gl_FragColor.rgb - totalEmissiveRadiance, 0.0), 0.99) + totalEmissiveRadiance;
  gl_FragColor.rgb = ddbBloomLevel * ddbLit * smoothstep(${TUNING.bloomThreshold.toFixed(4)}, ${(TUNING.bloomThreshold + TUNING.bloomSmoothing).toFixed(4)}, dot(ddbLit, ${LUMA}));
}`;

// DDB world units per model unit for node graphs (the potion liquid's level and colours depend
// on it). A shared uniform, so it can be tuned live.
export const NODE_WORLD_SCALE = { value: TUNING.nodeWorldScale };

// Node graph shader: the graph runs in DDB units (see node-material.mjs). The DDB-unit world is
// three world divided by c, the die's world scale times its geometry's scale (ddbModelScale:
// DDB_TO_DSN_SCALE for DSN's dice), so the World matrix is modelMatrix with that scale taken back
// out. Babylon's Time input advances 0.01 per 60 Hz frame (0.6 a second).
function patchNodeShader(shader, ddb, time) {
  const node = ddb.node;
  const S = "ddbModelScale";
  Object.assign(
    shader.uniforms,
    { ddbTime: time, ddbNodeWorldScale: NODE_WORLD_SCALE, ddbModelScale: ddb.modelScale ?? DSN_MODEL_SCALE },
    Object.fromEntries(Object.entries(ddb.nodeTextures).map(([k, v]) => [k, v])),
  );
  const world = /* glsl */ `
  float ddbNodeC = length(modelMatrix[0].xyz) * ${S} / ddbNodeWorldScale;
  mat4 ddbNodeWorld = mat4(modelMatrix[0] * ${S} / ddbNodeC, modelMatrix[1] * ${S} / ddbNodeC, modelMatrix[2] * ${S} / ddbNodeC, vec4(modelMatrix[3].xyz / ddbNodeC, 1.0));
  vec3 ddbNodeCamera = cameraPosition / ddbNodeC;
  float ddbNodeTime = ddbTime * 0.6;`;
  shader.vertexShader = shader.vertexShader
    .replace("void main() {", /* glsl */ `
uniform float ddbTime;
uniform float ddbNodeWorldScale;
uniform float ddbModelScale;
varying vec3 vDdbNodeP;
varying vec3 vDdbNodeN;
varying vec2 vDdbNodeUv;
${node.vertex ? SIMPLEX_GLSL : ""}
void main() {`)
    .replace("#include <begin_vertex>", /* glsl */ `#include <begin_vertex>
  vDdbNodeP = position / ${S};
  vDdbNodeN = normal;
  vDdbNodeUv = uv;
#ifdef DDB_NODE_VERTEX
  {
    vec3 ddbNodeP = vDdbNodeP;
    vec3 ddbNodeN = normal;
    vec2 ddbNodeUv = uv;
    ${world}
    vec3 ddbNodeVertex = ddbNodeP;
    ${node.vertex}
    transformed = ddbNodeVertex * ${S};
  }
#endif`);
  const samplers = node.textures.map((t) => `uniform sampler2D ${t.uniform};`).join("\n");
  shader.fragmentShader = shader.fragmentShader
    .replace("void main() {", /* glsl */ `
uniform mat4 modelMatrix;
uniform float ddbTime;
uniform float ddbNodeWorldScale;
uniform float ddbModelScale;
varying vec3 vDdbNodeP;
varying vec3 vDdbNodeN;
varying vec2 vDdbNodeUv;
${samplers}
${SIMPLEX_GLSL}
void main() {`)
    .replace("#include <dithering_fragment>", /* glsl */ `
  {
    vec3 ddbNodeP = vDdbNodeP;
    vec3 ddbNodeN = normalize(vDdbNodeN);
    vec2 ddbNodeUv = vDdbNodeUv;
    ${world}
    vec4 ddbNodeColor = vec4(1.0);
    ${node.fragment}
    gl_FragColor = ddbNodeColor;
  }
#include <dithering_fragment>`);
}

// Custom shader: DDB's source as a function, called at the end with the view-space normal and the
// view-space position in DDB units. iGlobalTime is DSN's time in seconds.
function patchCustomShader(shader, ddb, time) {
  const { custom, customUniforms } = ddb;
  Object.assign(shader.uniforms, customUniforms, { ddbModelScale: ddb.modelScale ?? DSN_MODEL_SCALE });
  if (timeUniform(custom)) shader.uniforms[timeUniform(custom)] = time;
  shader.vertexShader = shader.vertexShader
    .replace(
      "void main() {",
      "varying vec2 vDdbUv;\nvarying vec3 vDdbViewPos;\nuniform float ddbModelScale;\nvoid main() {",
    )
    .replace(
      "#include <project_vertex>",
      `#include <project_vertex>
  vDdbUv = uv;
  vDdbViewPos = mvPosition.xyz / (length(modelMatrix[0].xyz) * ddbModelScale);`,
    );
  shader.fragmentShader = shader.fragmentShader
    .replace("void main() {", `varying vec2 vDdbUv;
varying vec3 vDdbViewPos;
${shaderCode(custom)}
void main() {`)
    .replace("#include <dithering_fragment>", `  ddbSMain(gl_FragColor, normalize(normal), -vDdbViewPos);
#include <dithering_fragment>`);
}
