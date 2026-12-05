// D&D Beyond materials on Polyhedron's dice (vendor/dice-ddb-nice/polyhedron-shader.mjs): the
// scale between Polyhedron's die and DDB's model, which materials the standard patch draws, the
// colour spaces textures are preloaded in, and the glTF nodes each of a die's parts stands for.
import * as THREE from "three";
import { gateModelLoads, prepareSets, materialNodeNames, materialTextures, modelScale, textureSpaces } from "../../vendor/dice-ddb-nice/polyhedron-shader.mjs";
import { exportDir, plainMaterial } from "../../vendor/dice-ddb-nice/polyhedron-format.mjs";

// A cube of half-size 1, as Polyhedron.getShape describes a shape: face normals with their
// distance from the centre, and the faces each value is read from.
const axes = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const cube = {
  faces: axes.map((normal) => ({ normal, offset: 1 })),
  reads: axes.map((_, i) => ({ value: i + 1, faces: [i] })),
};

describe("Polyhedron materials: model scale", () => {
  it("is Polyhedron's face distance over the fit's", () => {
    expect(modelScale(cube, { inradius: 0.5 })).toBeCloseTo(2);
  });

  it("uses only the faces values are read from", () => {
    const shape = { faces: [{ offset: 1 }, { offset: 3 }, { offset: 2 }], reads: [{ value: 1, faces: [0] }, { value: 2, faces: [2] }] };
    expect(modelScale(shape, { inradius: 0.5 })).toBeCloseTo(3);
  });

  it("uses every face for a shape read from its vertices", () => {
    const vertexRead = { ...cube, readMode: "vertex", reads: [] };
    expect(modelScale(vertexRead, { inradius: 0.25 })).toBeCloseTo(4);
  });

  it("gives nothing without a shape or a fit", () => {
    expect(modelScale(null, { inradius: 1 })).toBeNull();
    expect(modelScale(cube, null)).toBeNull();
    expect(modelScale(cube, { inradius: 0 })).toBeNull();
  });
});

describe("Polyhedron materials: what the standard patch draws", () => {
  it("takes plain manifest materials and leaves node graphs and custom shaders baked", () => {
    expect(plainMaterial({ props: {}, textures: {} })).toBe(true);
    expect(plainMaterial({ props: {}, node: {} })).toBe(false);
    expect(plainMaterial({ props: {}, custom: {} })).toBe(false);
    expect(plainMaterial({ props: {}, procEmissive: {} })).toBe(false);
    expect(plainMaterial({ props: {}, nodeJson: "{\"liquid\":1}" })).toBe(false);
    expect(plainMaterial(null)).toBe(false);
  });

  it("preloads every texture a material loads: slots, shader samplers and node graph textures", () => {
    const sampler = (value: string) => ({ type: "sampler2D", value });
    const info = {
      props: {},
      textures: { albedoTexture: "a.png", bumpTexture: "b.png" },
      custom: { uniforms: [sampler("c.png"), { type: "float", value: 1 }] },
      procEmissive: { uniforms: [sampler("p.png")] },
      node: { textures: [{ uniform: "t0", url: "n.png" }] },
    };
    expect(materialTextures(info)).toEqual([
      { url: "a.png", srgb: true }, { url: "b.png", srgb: false },
      { url: "c.png", srgb: false }, { url: "p.png", srgb: false }, { url: "n.png", srgb: false },
    ]);
    expect(materialTextures(null)).toEqual([]);
  });

  it("preloads colour textures as sRGB, refraction both ways, the rest linear", () => {
    expect(textureSpaces("albedoTexture")).toEqual([true]);
    expect(textureSpaces("bumpTexture")).toEqual([false]);
    expect(textureSpaces("numberTexture")).toEqual([false]);
    expect(textureSpaces("refractionTexture")).toEqual([false, true]);
    expect(textureSpaces("subSurfaceRefractionTexture")).toEqual([false]);
  });
});

describe("Polyhedron materials: the nodes each part stands for", () => {
  it("names a part by its material, and a primitive without one as DDB's default", () => {
    // Themberchaud's d20, cut down: numbers under one node, the shell and an unmaterialled lava core.
    const mesh = (name: string, material?: THREE.Material) =>
      Object.assign(new THREE.Mesh(new THREE.BufferGeometry(), material), { name });
    const numbers = Object.assign(new THREE.Group(), { name: "d20_Numbers" });
    const numbersMat = Object.assign(new THREE.MeshStandardMaterial(), { name: "numbersMat" });
    numbers.add(mesh("d20_1", numbersMat), mesh("d20_2", numbersMat));
    const baseMat = Object.assign(new THREE.MeshStandardMaterial(), { name: "baseMat" });
    const dice = Object.assign(new THREE.Group(), { name: "dice" });
    dice.add(mesh("d20Stone", baseMat), mesh("d20Lava", new THREE.MeshStandardMaterial()));
    const scene = new THREE.Group();
    scene.add(numbers, dice);
    const names = materialNodeNames(scene);
    expect([...names.get("numbersMat")!]).toEqual(["d20_1", "d20_Numbers", "d20_2"]);
    expect([...names.get("baseMat")!]).toEqual(["d20Stone", "dice"]);
    expect([...names.get("default")!]).toEqual(["d20Lava", "dice"]);
  });
});

describe("Polyhedron materials: holding Polyhedron's loads of our models", () => {
  class Loader {
    calls: string[] = [];
    loadAsync(url: string) {
      this.calls.push(url);
      return Promise.resolve(`loaded ${url}`);
    }
  }
  class GLTFLoader extends Loader {}
  gateModelLoads(GLTFLoader);

  it("lets other files through, and a set that is not ours to load, without waiting", async () => {
    const loader = new GLTFLoader();
    await expect(loader.loadAsync("modules/polyhedron-3d-dice/assets/d20.glb")).resolves.toBe("loaded modules/polyhedron-3d-dice/assets/d20.glb");
    await expect(loader.loadAsync(`${exportDir("99999")}/d20.glb`)).resolves.toBe(`loaded ${exportDir("99999")}/d20.glb`);
    expect(loader.calls).toHaveLength(2);
  });

  it("holds a load of one of our models until its set has loaded", async () => {
    let release = () => {};
    const loaders = () => new Promise((resolve) => (release = () => resolve({})));
    vi.stubGlobal("game", { modules: { get: () => ({ API: { loaders } }) } });
    try {
      prepareSets([], [{ id: "04601", path: "themberchaud", manifest: "manifest.json" }]);
      const loader = new GLTFLoader();
      let done = false;
      const loading = loader.loadAsync(`${exportDir("04601")}/d20.glb`).then(() => (done = true));
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(done).toBe(false);
      release();
      await loading;
      expect(loader.calls).toEqual([`${exportDir("04601")}/d20.glb`]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("wraps a class once", () => {
    const wrapped = GLTFLoader.prototype.loadAsync;
    gateModelLoads(GLTFLoader);
    expect(GLTFLoader.prototype.loadAsync).toBe(wrapped);
    expect(() => gateModelLoads(undefined)).not.toThrow();
  });
});
