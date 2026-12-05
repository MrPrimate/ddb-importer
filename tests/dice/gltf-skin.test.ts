// Rest-pose skinning baked into a glTF (vendor/dice-ddb-nice/gltf-skin.mjs), as the export to
// Polyhedron does: the vertices land where the glTF spec puts them, written in the skinned node's
// own space, and the skins go.
import { bakeSkins, invert, nodeMatrix } from "../../vendor/dice-ddb-nice/gltf-skin.mjs";

type TypedArray = Float32Array | Uint8Array | Uint16Array;

// A glTF whose bufferViews point into one binary chunk built from the given arrays.
function model(arrays: TypedArray[], json: Record<string, any>): { json: Record<string, any>; bin: ArrayBuffer } {
  const views: Record<string, any>[] = [];
  let length = 0;
  for (const a of arrays) {
    length += (4 - (length % 4)) % 4;
    views.push({ buffer: 0, byteOffset: length, byteLength: a.byteLength });
    length += a.byteLength;
  }
  const bin = new Uint8Array(length);
  arrays.forEach((a, i) => bin.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), views[i].byteOffset));
  return { json: { buffers: [{ byteLength: length }], bufferViews: views, ...json }, bin: bin.buffer };
}

// An accessor's floats, read back from a baked model.
function floats(out: { json: any; bin: ArrayBuffer }, index: number) {
  const acc = out.json.accessors[index];
  const view = out.json.bufferViews[acc.bufferView];
  const n = { VEC3: 3, VEC4: 4 }[acc.type as "VEC3" | "VEC4"];
  return Array.from(new Float32Array(out.bin, view.byteOffset + (acc.byteOffset ?? 0), acc.count * n));
}

const apply = (m: number[], [x, y, z]: number[]) => [
  m[0] * x + m[4] * y + m[8] * z + m[12],
  m[1] * x + m[5] * y + m[9] * z + m[13],
  m[2] * x + m[6] * y + m[10] * z + m[14],
];

// One triangle on a skinned node, every vertex bound to joint 0 (node 1).
function triangle({ jointScale = [1, 1, 1], meshNode = {}, extraNodes = [] as any[], weights = null as TypedArray | null } = {}) {
  const positions = Float32Array.from([1, 0, 0, 0, 1, 0, 0, 0, 1]);
  const normals = Float32Array.from([0, 0, 1, 0, 0, 1, 0, 0, 1]);
  const joints = Uint8Array.from([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const w = weights ?? Float32Array.from([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]);
  return model([positions, normals, joints, w], {
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 1] },
      { bufferView: 1, componentType: 5126, count: 3, type: "VEC3" },
      { bufferView: 2, componentType: 5121, count: 3, type: "VEC4" },
      { bufferView: 3, componentType: w instanceof Float32Array ? 5126 : 5121, normalized: !(w instanceof Float32Array), count: 3, type: "VEC4" },
    ],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, JOINTS_0: 2, WEIGHTS_0: 3 }, material: 0 }] }],
    nodes: [{ mesh: 0, skin: 0, ...meshNode }, { name: "Root", scale: jointScale }, ...extraNodes],
    skins: [{ joints: [1] }],
    scenes: [{ nodes: [0, 1] }],
  });
}

describe("glTF skins baked at the rest pose", () => {
  it("shrinks a part whose root joint is scaled to nothing, as the d20's crit creatures are", () => {
    const out = bakeSkins(...Object.values(triangle({ jointScale: [0.001, 0.001, 0.001] })) as [any, ArrayBuffer]);
    expect(out.baked).toBe(1);
    const prim = out.json.meshes[0].primitives[0];
    expect(floats(out, prim.attributes.POSITION).map((v) => +v.toFixed(6))).toEqual([0.001, 0, 0, 0, 0.001, 0, 0, 0, 0.001]);
    expect(out.json.accessors[prim.attributes.POSITION].max).toEqual([0.001, 0.001, 0.001].map((v) => Math.fround(v)));
    expect(Object.keys(prim.attributes).sort()).toEqual(["NORMAL", "POSITION"]);
    expect(out.json.nodes[0].skin).toBeUndefined();
    expect(out.json.skins).toBeUndefined();
  });

  it("writes the result in the node's own space, so its transform puts it back where the spec does", () => {
    // The spec ignores a skinned node's transform: these vertices belong at the joint's x2.
    const meshNode = { translation: [3, 0, 0], scale: [0.5, 0.5, 0.5] };
    const out = bakeSkins(...Object.values(triangle({ jointScale: [2, 2, 2], meshNode })) as [any, ArrayBuffer]);
    const baked = floats(out, out.json.meshes[0].primitives[0].attributes.POSITION);
    const world = nodeMatrix(out.json.nodes[0]);
    const placed = [0, 1, 2].map((i) => apply(world, baked.slice(i * 3, i * 3 + 3)).map((v) => +v.toFixed(5)));
    expect(placed).toEqual([[2, 0, 0], [0, 2, 0], [0, 0, 2]]);
  });

  it("keeps normals unit length and reads normalized byte weights", () => {
    const weights = Uint8Array.from([255, 0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0]);
    const out = bakeSkins(...Object.values(triangle({ jointScale: [0.01, 0.01, 0.01], weights })) as [any, ArrayBuffer]);
    const prim = out.json.meshes[0].primitives[0];
    expect(floats(out, prim.attributes.NORMAL).map((v) => +v.toFixed(5))).toEqual([0, 0, 1, 0, 0, 1, 0, 0, 1]);
    expect(floats(out, prim.attributes.POSITION)[0]).toBeCloseTo(0.01);
  });

  it("gives a mesh another node also draws its own baked copy", () => {
    const { json, bin } = triangle({ jointScale: [0.5, 0.5, 0.5], extraNodes: [{ mesh: 0 }] });
    const out = bakeSkins(json, bin);
    expect(out.json.nodes[0].mesh).toBe(1);
    expect(out.json.nodes[2].mesh).toBe(0);
    expect(out.json.meshes[0].primitives[0].attributes.JOINTS_0).toBe(2);
    expect(out.json.meshes[1].primitives[0].attributes.JOINTS_0).toBeUndefined();
  });

  it("bakes two primitives sharing positions but bound to different joints apart", () => {
    const positions = Float32Array.from([1, 0, 0, 0, 1, 0, 0, 0, 1]);
    const toFirst = Uint8Array.from(new Array(12).fill(0));
    const toSecond = Uint8Array.from([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]);
    const weights = Float32Array.from([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]);
    const { json, bin } = model([positions, toFirst, toSecond, weights], {
      accessors: [
        { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 1] },
        { bufferView: 1, componentType: 5121, count: 3, type: "VEC4" },
        { bufferView: 2, componentType: 5121, count: 3, type: "VEC4" },
        { bufferView: 3, componentType: 5126, count: 3, type: "VEC4" },
      ],
      meshes: [{
        primitives: [
          { attributes: { POSITION: 0, JOINTS_0: 1, WEIGHTS_0: 3 } },
          { attributes: { POSITION: 0, JOINTS_0: 2, WEIGHTS_0: 3 } },
        ],
      }],
      nodes: [{ mesh: 0, skin: 0 }, { name: "Small", scale: [2, 2, 2] }, { name: "Large", scale: [3, 3, 3] }],
      skins: [{ joints: [1, 2] }],
      scenes: [{ nodes: [0, 1, 2] }],
    });
    const out = bakeSkins(json, bin);
    const [first, second] = out.json.meshes[0].primitives.map((p: any) => floats(out, p.attributes.POSITION)[0]);
    expect(first).toBeCloseTo(2);
    expect(second).toBeCloseTo(3);
  });

  it("leaves a model it cannot read as it was", () => {
    const { json, bin } = triangle();
    json.accessors[0].sparse = { count: 1 };
    const out = bakeSkins(json, bin);
    expect(out.baked).toBe(0);
    expect(out.json).toBe(json);
    expect(out.bin).toBe(bin);
    expect(bakeSkins({ nodes: [] }, bin).baked).toBe(0);
  });

  it("inverts a transform, and finds none for a zero scale", () => {
    const m = nodeMatrix({ translation: [1, 2, 3], rotation: [0, 0.7071068, 0, 0.7071068], scale: [2, 2, 2] });
    const back = apply(invert(m)!, apply(m, [1, 1, 1])).map((v) => +v.toFixed(5));
    expect(back).toEqual([1, 1, 1]);
    expect(invert(nodeMatrix({ scale: [0, 1, 1] }))).toBeNull();
  });
});
