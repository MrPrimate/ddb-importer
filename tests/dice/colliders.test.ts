// Generic collider derivation (vendor/dice-ddb-nice/derive) on ideal dice built from the
// template's own face planes: the result must keep the template's values and rotation table and
// undo a small tilt of the model.
import fs from "node:fs";
import path from "node:path";
import { deriveCollider, polyhedron, DIE_FACES } from "../../vendor/dice-ddb-nice/derive/collider.mjs";

type Vec = [number, number, number];
const template = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "../../vendor/dice-ddb-nice/derive/template.json"), "utf8"));

// A rotation about an axis (Rodrigues), as a function on points.
function rotation(axis: Vec, deg: number) {
  const l = Math.hypot(...axis), [x, y, z] = axis.map((v) => v / l), a = (deg * Math.PI) / 180;
  const c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  const m = [
    [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
    [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
    [t * x * z - s * y, t * y * z + s * x, t * z * z + c],
  ];
  return (p: Vec): Vec => [0, 1, 2].map((r) => m[r][0] * p[0] + m[r][1] * p[1] + m[r][2] * p[2]) as Vec;
}

// The template die as one triangulated mesh part, optionally turned.
function idealDie(die: string, turn = (p: Vec) => p) {
  const { verts, faces } = polyhedron(template.dice[die].normals.map((n: Vec) => ({ n, d: 1 })));
  const positions = new Float32Array((verts as Vec[]).flatMap((v) => turn(v)));
  const indices = Uint32Array.from(faces.flatMap((f: number[]) => f.slice(1, -1).flatMap((_, i) => [f[0], f[i + 1], f[i + 2]])));
  return [{ material: "body", positions, indices }];
}

const angleDeg = (q: number[]) => (2 * Math.acos(Math.min(1, Math.abs(q[3]))) * 180) / Math.PI;

describe("generic colliders", () => {
  for (const die of Object.keys(DIE_FACES)) {
    it(`fit the template ${die} with its values and rotation table`, () => {
      const c = deriveCollider(die, idealDie(die), template);
      expect(c.rotationCombinations).toBe(template.dice[die].rotationCombinations);
      expect(c.faceInfo.map((f: { value: number }) => f.value)).toEqual(template.dice[die].values);
      expect(angleDeg(c.meshRotation)).toBeLessThan(0.5);
      expect(Math.hypot(...c.meshOffset)).toBeLessThan(1e-3);
    });
  }

  it("turn a tilted model back onto the template", () => {
    const c = deriveCollider("d20", idealDie("d20", rotation([1, 2, 3], 3)), template);
    expect(c.stats.method).toBe("faces");
    expect(angleDeg(c.meshRotation)).toBeCloseTo(3, 1);
  });

  it("refuse a die with no template", () => {
    expect(() => deriveCollider("d3", idealDie("d6"), template)).toThrow(/no template/);
  });
});
