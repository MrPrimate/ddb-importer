// The pure half of the Polyhedron export (vendor/dice-ddb-nice/polyhedron-format.mjs): face
// layouts from derived colliders, the material bake and glTF material, and the file plumbing.
import {
  faceLayout, dieFit, bakePlan, bakePixels, gltfMaterial, withMaterials, materialRoles, parseGlb, writeGlb, relativePath, materialFamily,
  lostFeatures, critFxFor, hexChannels, toLinear, toSrgb, recordId, exportDir, versionQuery, FAMILY_PHYSICS,
  exportedSetOf, setsInUse,
} from "../../vendor/dice-ddb-nice/polyhedron-format.mjs";
import { MIN_POLYHEDRON, versionAtLeast } from "../../vendor/dice-ddb-nice/config.mjs";

// A plastic-style die material: flat albedo, a light-ground number atlas.
const plastic = {
  die: "d20",
  name: "default",
  props: { albedoColor: "#ee0000", numberColor: "#cccccc", metallic: 0.1, roughness: 0.15, numberTexture: "d20_numbers", bumpTexture: "bumpSmooth" },
  textures: { numberTexture: "http://x/ddb-dice/bundles/plastic/images/d20_numbers-gs.png", bumpTexture: "http://x/ddb-dice/bundles/plastic/images/smooth.png" },
  procedural: {},
};

// A Blacksmith-style die: textured metal, numbers only engraved in its own normal map.
const blacksmith = {
  die: "d20",
  name: "default",
  props: { metallic: 0.8, roughness: 0.25, albedoTexture: "baseColor", metallicTexture: "metallic", roughnessTexture: "roughness", bumpTexture: "d20_normal", useNumbers: false, numberColor: "#31120d" },
  textures: { albedoTexture: "a.jpg", metallicTexture: "m.jpg", roughnessTexture: "r.jpg", bumpTexture: "n.jpg" },
  procedural: {},
};

const rgba = (...texels: number[][]) => Uint8ClampedArray.from(texels.flat());

describe("Polyhedron export: face layouts", () => {
  it("keeps DDB's values and normals", () => {
    const collider = { faceInfo: [{ value: 5, normal: [0, 1, 0] }, { value: 12, normal: [0, -1, 0] }] };
    expect(faceLayout("d20", collider)).toEqual([{ up: [0, 1, 0], value: 5 }, { up: [0, -1, 0], value: 12 }]);
  });

  it("counts the tens die 0..90 from the collider's labels, as Polyhedron does", () => {
    const collider = { faceInfo: [{ value: 10, label: 100, normal: [0, 1, 0] }, { value: 1, label: 10, normal: [1, 0, 0] }, { value: 9, label: 90, normal: [0, 0, 1] }] };
    expect(faceLayout("d100", collider)?.map((f) => f.value)).toEqual([0, 10, 90]);
  });

  it("points a d4's values at the corner opposite each face", () => {
    const collider = { faceInfo: [{ value: 3, label: 3, normal: [0.6, -0.56, 0.57] }] };
    expect(faceLayout("d4", collider)).toEqual([{ up: [-0.6, 0.56, -0.57], value: 3 }]);
  });

  it("drops faces without a value and dice without face data", () => {
    const collider = { faceInfo: [{ value: 0, normal: [0, 1, 0] }, { value: 3, normal: [1, 0, 0] }] };
    expect(faceLayout("d6", collider)).toEqual([{ up: [1, 0, 0], value: 3 }]);
    expect(faceLayout("d6", {})).toBeNull();
  });
});

describe("Polyhedron export: fit", () => {
  // A quarter turn about y: the collider's space is the model turned by it, then moved.
  const s = Math.SQRT1_2;
  const turned = {
    derived: true, baked: true, meshRotation: [0, s, 0, s], meshOffset: [-1, -2, -3],
    stats: { planeDistance: 0.87 },
    faceInfo: [{ value: 5, label: 5, normal: [1, 0, 0] }, { value: 12, label: 12, normal: [0, 0, 1] }],
  };

  it("turns the collider's normals back into the model's space", () => {
    // The inverse quarter turn about y takes +x to +z and +z to -x.
    expect(faceLayout("d20", turned)).toEqual([{ up: [0, 0, 1], value: 5 }, { up: [-1, 0, 0], value: 12 }]);
  });

  it("puts the centre where the collider's origin sits in the model, at the face distance", () => {
    const faces = Array.from({ length: 20 }, (_, i) => ({ up: [0, 1, 0], value: i + 1 }));
    // -meshOffset is (1, 2, 3) in the collider; turned back about y it is (-3, 2, 1).
    expect(dieFit("d20", turned, faces)).toEqual({ centre: [-3, 2, 1], inradius: 0.87 });
  });

  it("gives no fit unless every face has an entry and the collider is derived and baked", () => {
    const faces = Array.from({ length: 20 }, (_, i) => ({ up: [0, 1, 0], value: i + 1 }));
    expect(dieFit("d20", turned, faces.slice(1))).toBeNull();
    expect(dieFit("d20", { ...turned, baked: false }, faces)).toBeNull();
    expect(dieFit("d20", { ...turned, derived: false }, faces)).toBeNull();
    expect(dieFit("d20", { ...turned, stats: {} }, faces)).toBeNull();
    expect(dieFit("d4", turned, faces.slice(0, 4))).toEqual({ centre: [-3, 2, 1], inradius: 0.87 });
  });
});

describe("Polyhedron export: bake plan and pixels", () => {
  it("plans a plastic die: atlas numbers in sRGB, body colour linear", () => {
    const plan = bakePlan(plastic);
    expect(plan.numbers).toBe("texture");
    expect(plan.bakeBase).toBe(true);
    expect(plan.bakeMr).toBe(true);
    expect(plan.albedo[0]).toBeCloseTo(0xee / 255);
    expect(plan.numberFill[0]).toBeCloseTo(toLinear(0xcc / 255));
  });

  it("plans a Blacksmith die: engraved numbers, metal and roughness maps baked together", () => {
    const plan = bakePlan(blacksmith);
    expect(plan.numbers).toBe("normal");
    expect(plan.textures).toMatchObject({ albedo: "a.jpg", normal: "n.jpg", metallic: "m.jpg", roughness: "r.jpg", numbers: null });
    expect(plan.bakeMr).toBe(true);
  });

  it("paints numbers over the body where the atlas covers, matte and not metal", () => {
    const plan = bakePlan(plastic);
    // Two texels: background (white) and a full glyph (black), on a light-ground atlas.
    const numbers = rgba([255, 255, 255, 255], [0, 0, 0, 255], [255, 255, 255, 255], [255, 255, 255, 255]);
    const { base, mr } = bakePixels(plan, { numbers }, 2);
    expect(base![0]).toBe(Math.round(toSrgb(0xee / 255) * 255));
    expect(base![4]).toBe(0xcc);
    expect(mr![1]).toBe(Math.round(0.15 * 255));
    expect(mr![2]).toBe(Math.round(0.1 * 255));
    expect(mr![5]).toBe(Math.round(0.9 * 255));
    expect(mr![6]).toBe(0);
  });

  it("reads a light-on-dark atlas inverted", () => {
    const plan = bakePlan(plastic);
    const numbers = rgba([0, 0, 0, 255], [0, 0, 0, 255], [0, 0, 0, 255], [255, 255, 255, 255]);
    const { base } = bakePixels(plan, { numbers }, 2);
    expect(base![0]).toBe(Math.round(toSrgb(0xee / 255) * 255));
    expect(base![12]).toBe(0xcc);
  });

  it("multiplies metal and roughness maps into the glTF channels", () => {
    const plan = bakePlan(blacksmith);
    const flat = (v: number) => rgba([v, v, v, 255]);
    const { base, mr } = bakePixels(plan, { albedo: flat(255), metallic: flat(128), roughness: flat(255), normal: rgba([128, 128, 255, 255]) }, 1);
    expect(base!.slice(0, 3)).toEqual(Uint8ClampedArray.from([255, 255, 255]));
    expect(mr![1]).toBe(Math.round(0.25 * 255));
    expect(mr![2]).toBe(Math.round(0.8 * (128 / 255) * 255));
  });
});

describe("Polyhedron export: glTF material", () => {
  it("uses baked textures at full factors, with the normal map and emissive", () => {
    const info = { ...plastic, props: { ...plastic.props, emissiveColor: "#ffffff", emissiveIntensity: 2 } };
    const plan = bakePlan(info);
    const { material, images, extensionsUsed } = gltfMaterial(info, plan, { base: "d20-color.jpg", mr: "d20-orm.jpg", normal: "../n.png" }, 3);
    expect(material.pbrMetallicRoughness).toMatchObject({ baseColorFactor: [1, 1, 1, 1], metallicFactor: 1, roughnessFactor: 1, baseColorTexture: { index: 3 }, metallicRoughnessTexture: { index: 4 } });
    expect(material.normalTexture).toEqual({ index: 5 });
    expect(images.map((i: { uri: string }) => i.uri)).toEqual(["d20-color.jpg", "d20-orm.jpg", "../n.png"]);
    expect(material.emissiveFactor).toEqual([1, 1, 1]);
    expect(extensionsUsed).toContain("KHR_materials_emissive_strength");
  });

  it("keeps plain scalars when nothing is baked, and carries clear coat and alpha", () => {
    const info = { die: "d6", name: "Die", props: { albedoColor: "#336699", metallic: 0.3, roughness: 0.4, clearCoatIOR: 0.8, clearCoatRoughness: 0.1, alpha: 0.5 }, textures: {}, procedural: {} };
    const plan = bakePlan(info);
    const { material, images } = gltfMaterial(info, plan, {});
    expect(images).toEqual([]);
    expect(material.pbrMetallicRoughness.baseColorFactor).toEqual([...hexChannels("#336699")!, 0.5]);
    expect(material.pbrMetallicRoughness.metallicFactor).toBe(0.3);
    expect(material.alphaMode).toBe("BLEND");
    expect(material.extensions.KHR_materials_clearcoat).toEqual({ clearcoatFactor: 0.8, clearcoatRoughnessFactor: 0.1 });
  });

  it("keeps the model's own textures where the manifest gives none, and lists the baked slots", () => {
    const info = { die: "d6", name: "M_D6", props: { dissolveTexture: "noise" }, textures: {}, procedural: {} };
    const own = {
      name: "M_D6",
      pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicRoughnessTexture: { index: 1 } },
      normalTexture: { index: 2 }, emissiveFactor: [1, 0, 0], emissiveTexture: { index: 3 }, alphaMode: "MASK", alphaCutoff: 0.4,
    };
    const plan = bakePlan(info, { albedo: "own-base.png", mr: "own-mr.png" });
    expect(plan.bakeBase).toBe(false);
    expect(plan.bakeMr).toBe(false);
    const { material, images } = gltfMaterial(info, plan, {}, 4, own);
    expect(images).toEqual([]);
    expect(material.pbrMetallicRoughness).toMatchObject({ baseColorTexture: { index: 0 }, metallicRoughnessTexture: { index: 1 }, metallicFactor: 0, roughnessFactor: 0.5 });
    expect(material).toMatchObject({ name: "M_D6", normalTexture: { index: 2 }, emissiveFactor: [1, 0, 0], emissiveTexture: { index: 3 }, alphaMode: "MASK", alphaCutoff: 0.4 });
    expect(material.extras).toEqual({ ddbName: "M_D6", ddbBaked: [] });
  });

  it("bakes numbers over the model's own colour when the manifest has an atlas but no albedo", () => {
    const info = { ...plastic, textures: { numberTexture: plastic.textures.numberTexture } };
    const plan = bakePlan(info, { albedo: "own-base.png", mr: "own-mr.png" });
    expect(plan.textures.albedo).toBe("own-base.png");
    expect(plan.textures.metallic).toBe("own-mr.png");
    expect(plan.roughnessFromMetallicGreen).toBe(true);
    const { material } = gltfMaterial(info, plan, { base: "d20-color.jpg", mr: "d20-orm.jpg" }, 2);
    expect(material.extras.ddbBaked).toEqual(["map", "metalnessMap", "roughnessMap"]);
  });

  it("builds listed plain materials, keeps unlisted and shader ones, and drops hidden ones", () => {
    const plain = { name: "Body", props: {}, textures: {} };
    const materials = new Map<string, object>([["Body", plain], ["Liquid", { name: "Liquid", props: {}, nodeJson: "{}" }]]);
    const info = { hiddenMaterials: ["Crit"], materialFor: (n?: string) => (n ? materials.get(n) ?? null : plain) };
    const json = {
      materials: [{ name: "Body" }, { name: "Crit" }, { name: "Liquid" }, { name: "Gem" }],
      meshes: [{ primitives: [{ material: 0 }, {}] }],
    };
    expect(materialRoles(json, info).map((r: { role: string }) => r.role)).toEqual(["build", "drop", "keep", "keep", "build"]);
  });

  it("rewrites materials by role, drops hidden parts and empty meshes, and relinks the model's files", () => {
    const json = {
      asset: { version: "2.0" },
      buffers: [{ uri: "d20.bin", byteLength: 4 }, { uri: "data:application/octet-stream;base64,AAAA", byteLength: 3 }],
      images: [{ uri: "own.png" }],
      samplers: [{ magFilter: 9729 }],
      textures: [{ source: 0, sampler: 0 }],
      materials: [{ name: "Body" }, { name: "Crit" }, { name: "Gem" }],
      meshes: [{ primitives: [{ attributes: {}, material: 0 }, { attributes: {}, material: 2 }] }, { primitives: [{ attributes: {}, material: 1 }] }],
      nodes: [{ mesh: 0 }, { mesh: 1 }],
      animations: [{ channels: [] }],
      extensionsUsed: ["KHR_materials_variants"],
    };
    const built = { material: { name: "Body", extras: { ddbBaked: ["map"] } }, images: [{ uri: "d20-color.jpg" }], extensionsUsed: ["KHR_materials_clearcoat"] };
    const out = withMaterials(json, [{ role: "build", built }, { role: "drop" }, { role: "keep" }], (uri: string) => `../../bundles/set/models/${uri}`);
    expect(out.buffers[0].uri).toBe("../../bundles/set/models/d20.bin");
    expect(out.buffers[1].uri).toMatch(/^data:/);
    expect(out.images).toEqual([{ uri: "../../bundles/set/models/own.png" }, { uri: "d20-color.jpg" }]);
    expect(out.samplers).toEqual([{ magFilter: 9729 }, {}]);
    expect(out.textures).toEqual([{ source: 0, sampler: 0 }, { source: 1, sampler: 1 }]);
    expect(out.materials).toEqual([{ name: "Body", extras: { ddbBaked: ["map"] } }, { name: "Gem" }]);
    expect(out.meshes).toHaveLength(1);
    expect(out.meshes[0].primitives.map((p: { material: number }) => p.material)).toEqual([0, 1]);
    expect(out.nodes).toEqual([{ mesh: 0 }, {}]);
    expect(out.animations).toBeUndefined();
    expect(out.extensionsUsed).toEqual(["KHR_materials_variants", "KHR_materials_clearcoat"]);
    expect(json.materials).toHaveLength(3);
  });
});

describe("Polyhedron export: files and records", () => {
  it("writes and reads back a GLB", () => {
    const json = { asset: { version: "2.0" }, buffers: [{ byteLength: 5 }] };
    const bin = Uint8Array.from([1, 2, 3, 4, 5]).buffer;
    const glb = writeGlb(json, bin);
    expect(glb.byteLength % 4).toBe(0);
    const back = parseGlb(glb);
    expect(back.json).toEqual(json);
    expect(Array.from(new Uint8Array(back.bin!)).slice(0, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it("finds relative paths between Data folders", () => {
    expect(relativePath("ddb-dice/polyhedron/00802", "ddb-dice/bundles/blacksmith/copper/images/d20normal.jpg")).toBe("../../bundles/blacksmith/copper/images/d20normal.jpg");
    expect(relativePath("ddb-dice/polyhedron/00802", "ddb-dice/polyhedron/00802/d20-color.jpg")).toBe("d20-color.jpg");
    expect(relativePath("ddb-dice/polyhedron/00305", "modules/dice-ddb-nice/ddb-cache/plastic/images/x.png")).toBe("../../../modules/dice-ddb-nice/ddb-cache/plastic/images/x.png");
  });

  it("names records, folders and the version marker", () => {
    expect(recordId("00802")).toBe("dice-ddb-nice-00802");
    expect(exportDir("00802")).toBe("ddb-dice/polyhedron/00802");
    expect(versionQuery).toMatch(/^\?v=\d+$/);
  });

  it("picks the set's material family, for Polyhedron's impact sounds and physics", () => {
    expect(materialFamily(blacksmith)).toBe("metal");
    expect(materialFamily(plastic)).toBe("plastic");
    expect(materialFamily({ props: { alpha: 0.5 } })).toBe("glass");
    expect(materialFamily({ props: { metallic: 0.5, alpha: 0.9 } })).toBe("glass");
    for (const physics of Object.values(FAMILY_PHYSICS)) {
      expect(physics.relMass).toBeGreaterThanOrEqual(0.55);
      expect(physics.relMass).toBeLessThanOrEqual(5.6);
      expect(physics.friction).toBeGreaterThanOrEqual(0.22);
      expect(physics.friction).toBeLessThanOrEqual(0.45);
      expect(physics.restitution).toBeGreaterThanOrEqual(0.38);
      expect(physics.restitution).toBeLessThanOrEqual(0.55);
    }
  });

  it("reports what the export drops", () => {
    expect(lostFeatures(plastic)).toEqual([]);
    const fancy = { ...plastic, textures: { ...plastic.textures, glitterNoiseTexture: "g.png" }, siblings: [{}], collisionSounds: ["c.wav"] };
    // Glitter is drawn by the shader hook (polyhedron-shader.mjs) and sibling models by the effects
    // (polyhedron-effects.mjs); collision sounds are not carried.
    expect(lostFeatures(fancy)).toEqual(["collision sounds"]);
    // Shader materials and procedural emissive shaders are built by the material hook.
    expect(lostFeatures({ ...plastic, node: {} })).toEqual([]);
    expect(lostFeatures({ ...plastic, procedural: { emissiveTexture: {} } })).toEqual([]);
    expect(lostFeatures({ ...plastic, procedural: { albedoTexture: {} } })).toEqual(["procedural textures"]);
  });

  it("carries trigger effects, removal ones and the model's clips, but not result poses", () => {
    const effects = {
      ...plastic,
      sounds: [{ trigger: "rollBegin", url: "s.mp3" }, { trigger: "dieRemoved", url: "r.mp3" }],
      animations: [{ name: "glow", trigger: "maxRoll" }],
      particles: [{ trigger: "rollBegin" }],
    };
    expect(lostFeatures(effects)).toEqual([]);
    const removal = { ...effects, animations: [{ choices: [[{ name: "shrink", trigger: "critDieRemoved" }]] }] };
    expect(lostFeatures(removal)).toEqual([]);
    expect(lostFeatures({ ...plastic, resultClips: new Map([[20, "spin"]]) })).toEqual(["result poses"]);
    expect(lostFeatures({ ...plastic, restClip: "Pulsing" })).toEqual([]);
  });
});

describe("Polyhedron export: crit shows", () => {
  it("gives way to the die's own effects on a max or min roll, kind by kind", () => {
    expect(critFxFor(plastic)).toBeNull();
    expect(critFxFor({ ...plastic, sounds: [{ trigger: "rollBegin", url: "s.mp3" }] })).toBeNull();
    expect(critFxFor({ ...plastic, sounds: [{ trigger: "maxRoll", url: "crit.mp3" }] })).toEqual({ crit: "custom" });
    expect(critFxFor({ ...plastic, particles: [{ trigger: "minRoll" }] })).toEqual({ fumble: "custom" });
    expect(critFxFor({ ...plastic, animations: [{ choices: [[{ trigger: "rollComplete" }], [{ trigger: "maxRoll" }]] }] }))
      .toEqual({ crit: "custom" });
    expect(critFxFor({ ...plastic, sounds: [{ trigger: "maxRoll" }, { trigger: "minRoll" }] })).toBe("custom");
  });

  it("counts the die's sibling models", () => {
    expect(critFxFor({ ...plastic, siblings: [{ animations: [{ name: "dragon", trigger: "maxRoll" }] }] }))
      .toEqual({ crit: "custom" });
    expect(critFxFor(null)).toBeNull();
  });
});

describe("Polyhedron export: the oldest Polyhedron it works with", () => {
  it("compares dotted versions number by number", () => {
    expect(versionAtLeast("0.4.3", MIN_POLYHEDRON)).toBe(true);
    expect(versionAtLeast("0.4.10", "0.4.3")).toBe(true);
    expect(versionAtLeast("0.5", "0.4.3")).toBe(true);
    expect(versionAtLeast("0.4.1", "0.4.3")).toBe(false);
    expect(versionAtLeast(undefined, "0.4.3")).toBe(false);
  });
});

describe("Polyhedron export: the sets in use load first", () => {
  it("finds the set of a file this export wrote, and nothing for any other file", () => {
    expect(exportedSetOf(`${exportDir("04601")}/d20.glb?v=7`)).toBe("04601");
    expect(exportedSetOf(`http://host:30000/${exportDir("03301")}/d10.glb`)).toBe("03301");
    expect(exportedSetOf("ddb-dice/bundles/themberchaud/models/d20.glb")).toBeNull();
    expect(exportedSetOf("modules/polyhedron-3d-dice/assets/d20.glb")).toBeNull();
    expect(exportedSetOf(undefined)).toBeNull();
  });

  it("puts the user's own dice first, then other users', the world default and actors'", () => {
    const set = (id: string) => ({ theme: `imported-${recordId(id)}`, overrides: {} });
    const own = { active: "a", sets: [{ id: "a", ...set("04601"), overrides: { d10: `imported-${recordId("03301")}` } }] };
    const result = setsInUse({
      own,
      users: [{ sets: [set("00501")] }, { sets: [set("04601")] }, undefined],
      worldDefault: JSON.stringify(set("00701")),
      actors: [{ theme: `imported-${recordId("08701")}` }, null],
    });
    expect(result.first).toEqual(["04601", "03301"]);
    expect(result.then).toEqual(["00501", "00701", "08701"]);
  });

  it("puts the world default first when it is forced or the user has no dice of their own", () => {
    const worldDefault = { theme: `imported-${recordId("00701")}` };
    const own = { sets: [{ theme: `imported-${recordId("04601")}` }] };
    expect(setsInUse({ own, worldDefault, forced: true })).toEqual({ first: ["00701"], then: [] });
    expect(setsInUse({ own: undefined, worldDefault })).toEqual({ first: ["00701"], then: [] });
    expect(setsInUse({ own: { sets: [{ theme: "polyhedron-classic" }] }, worldDefault }).first).toEqual(["00701"]);
  });

  it("finds nothing in values it does not recognise", () => {
    expect(setsInUse({ own: { sets: [{ theme: "marble" }] }, users: [42, "text"], actors: [{}] }))
      .toEqual({ first: [], then: [] });
    expect(setsInUse()).toEqual({ first: [], then: [] });
  });
});
