// D&D Beyond effects on Polyhedron's dice (vendor/dice-ddb-nice/polyhedron-effects.mjs): Polyhedron's
// die types and results as Dice So Nice's (which the trigger code counts in), the result face,
// where a die's model sits in Polyhedron's die (for its sibling models), and when Polyhedron
// fades a roll and whether a die has a removal to show first.
import * as THREE from "three";
import {
  dieType, dsnValue, fadeStart, resultTop, showsRemoval, siblingPlace,
} from "../../vendor/dice-ddb-nice/polyhedron-effects.mjs";

describe("Polyhedron effects: dice and results", () => {
  it("names the tens die d100 and gives it Dice So Nice's digit", () => {
    expect(dieType({ type: "d10", shapeId: "d10t" })).toBe("d100");
    expect(dieType({ type: "d20", shapeId: "d20" })).toBe("d20");
    expect(dsnValue("d100", 0)).toBe(10);
    expect(dsnValue("d100", 70)).toBe(7);
    expect(dsnValue("d10", 10)).toBe(10);
    expect(dsnValue("d20", "20")).toBe(20);
  });

  it("gives no value for a ghost die", () => {
    expect(dsnValue("d20", null)).toBeNull();
    expect(dsnValue("d20", undefined)).toBeNull();
    expect(dsnValue("d20", "?")).toBeNull();
  });

  it("reads the result face from Polyhedron's shape", () => {
    const shape = { reads: [{ value: 1, dir: [0, -1, 0] }, { value: 20, dir: [0, 1, 0] }] };
    expect(resultTop(shape, 20)).toEqual([0, 1, 0]);
    expect(resultTop(shape, "1")).toEqual([0, -1, 0]);
    expect(resultTop(shape, 7)).toBeNull();
    expect(resultTop(null, 20)).toBeNull();
  });
});

// Polyhedron.importedFrame's entry for one value: its turn, and the matrix
// turn * scale * (model - centre) (scale a 3x3, here diagonal), column major.
function frameValue(quaternion: number[], scale: number[], centre: number[]) {
  const s = new THREE.Matrix4().makeScale(scale[0], scale[1], scale[2]);
  const matrix = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().fromArray(quaternion))
    .multiply(s)
    .multiply(new THREE.Matrix4().makeTranslation(-centre[0], -centre[1], -centre[2]));
  return { quaternion, matrix: matrix.toArray() };
}
const place = () => ({ offset: new THREE.Vector3(), turn: new THREE.Quaternion(), unit: 0 });
const quarterTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2).toArray();

describe("Polyhedron effects: a sibling model's place in the die", () => {
  it("puts a model point where Polyhedron's matrix for the value puts it, at the die's size", () => {
    const value = frameValue(quarterTurn, [2, 2, 2], [0.1, -0.2, 0.3]);
    const f = siblingPlace(value, 3, place());
    const point = new THREE.Vector3(0.4, 0.5, -0.6);
    const expected = point.clone().applyMatrix4(new THREE.Matrix4().fromArray(value.matrix)).multiplyScalar(3);
    const got = point.clone().applyQuaternion(f.turn).multiplyScalar(f.unit).add(f.offset);
    expect(got.distanceTo(expected)).toBeLessThan(1e-9);
  });

  it("keeps a d10's model origin but not its stretch: one size, the stretch's volume", () => {
    const value = frameValue(quarterTurn, [0.9, 0.9, 1.2], [0, 0, 0.1]);
    const f = siblingPlace(value, 1, place());
    expect(f.unit).toBeCloseTo(Math.cbrt(0.9 * 0.9 * 1.2));
    expect(f.turn.toArray()).toEqual(quarterTurn);
    const origin = new THREE.Vector3().applyMatrix4(new THREE.Matrix4().fromArray(value.matrix));
    expect(f.offset.distanceTo(origin)).toBeLessThan(1e-9);
  });

  it("gives the same place on every frame (the result object is shared between calls)", () => {
    const value = frameValue([0, 0, 0, 1], [2, 2, 2], [0.1, 0, 0]);
    const out = place();
    const first = { unit: siblingPlace(value, 2, out).unit, offset: out.offset.toArray() };
    for (let i = 0; i < 5; i++) siblingPlace(value, 2, out);
    expect(out.unit).toBe(first.unit);
    expect(out.offset.toArray()).toEqual(first.offset);
  });
});

describe("Polyhedron effects: the fade and the removal before it", () => {
  it("fades once the play has rested for its hold time, at the play's speed", () => {
    expect(fadeStart({ start: 1000, duration: 1.5, speed: 0.5, holdMs: 2000, hold: null })).toBe(1000 + 3000 + 2000);
  });

  it("follows a held play's release, and gives nothing it cannot know", () => {
    expect(fadeStart({ start: 1000, duration: 1, speed: 1, holdMs: 2000, hold: { releasedAt: 9000 } })).toBe(9000);
    expect(fadeStart({ start: 1000, duration: 1, speed: 1, holdMs: 2000, hold: { releasedAt: null } })).toBeNull();
    expect(fadeStart({ start: 1000, duration: Infinity, speed: 1, holdMs: 2000 })).toBeNull();
    expect(fadeStart(null)).toBeNull();
  });

  it("knows a die with removal particles, animations or sibling animations from one without", () => {
    const removal = ["dieRemoved", "nonCritNonFailDieRemoved"];
    const rime = { particles: [{ trigger: "dieRemoved", loop: true }], animations: [{ trigger: "rollComplete" }] };
    const melt = { siblings: [{ animations: [{ trigger: "nonCritNonFailDieRemoved" }], particles: [] }] };
    const summons = { animations: [{ choices: [[{ trigger: "maxRoll" }], [{ trigger: "dieRemoved" }]] }] };
    const plain = { animations: [{ trigger: "rollComplete" }], particles: [], siblings: [] };
    expect(showsRemoval(rime, removal)).toBe(true);
    expect(showsRemoval(melt, removal)).toBe(true);
    expect(showsRemoval(summons, removal)).toBe(true);
    expect(showsRemoval(plain, removal)).toBe(false);
    expect(showsRemoval(null, removal)).toBe(false);
  });
});
