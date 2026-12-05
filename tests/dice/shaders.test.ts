// The dice library patches three.js's physical material shader (numbers, marble, glitter,
// dissolve, DDB's lights, emissive boost, the opacity texture's alpha channel) by replacing lines of
// it. A three.js upgrade in Dice So Nice can move those lines and silently drop a feature, so the
// patches run here against three.js r184, the version Dice So Nice 6.4 ships.
import fs from "node:fs";
import path from "node:path";
import { ShaderLib, REVISION } from "three";
import { patchShader } from "../../vendor/dice-ddb-nice/material.mjs";

const MATERIAL = path.resolve(import.meta.dirname, "../../vendor/dice-ddb-nice/material.mjs");
const DEFINES = ["DDB_DISSOLVE", "DDB_LIGHTS", "DDB_NUMBERS_DDB", "DDB_MARBLE_DDB", "DDB_GLITTER_DDB", "DDB_EMISSIVE_BOOST"];

const physical = () => ({
  vertexShader: ShaderLib.physical.vertexShader,
  fragmentShader: ShaderLib.physical.fragmentShader,
  uniforms: {} as Record<string, unknown>,
});

describe("dice shader patches on three.js", () => {
  it("run against the three.js Dice So Nice ships", () => {
    expect(REVISION).toBe("184");
  });

  it("apply every feature's patch to the physical shader", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const shader = physical();
    const material = { name: "test", userData: { ddb: {} }, defines: Object.fromEntries(DEFINES.map((d) => [d, ""])) };
    patchShader(shader, material);
    const missed = warn.mock.calls.map((c) => String(c[0])).filter((m) => m.includes("did not apply"));
    warn.mockRestore();
    expect(missed).toEqual([]);
    // The patches really went in (an early return would also give no warnings).
    expect(shader.fragmentShader).toContain("DDB's removal dissolve");
    expect(shader.fragmentShader).toContain("normal = ddbPerturb(");
    expect(shader.vertexShader).toContain("vDdbNormalObj = objectNormal;");
    expect(shader.fragmentShader).toContain("diffuseColor.a *= texture2D(alphaMap, vAlphaMapUv).a;");
    expect(shader.fragmentShader).not.toContain("#include <alphamap_fragment>");
    expect(material.userData).toHaveProperty("ddbUniforms", shader.uniforms);
  });

  it("anchor only on lines three.js's physical shader has", () => {
    const src = fs.readFileSync(MATERIAL, "utf8");
    // .replace("anchor", ...) calls and the standard path's ["anchor", patch] tables
    const anchors = new Set([...src.matchAll(/(?:\.replace\(|\[)\s*"(#include <[a-z_]+>|void main\(\) \{)"/g)].map((m) => m[1]));
    expect(anchors.size).toBeGreaterThan(10);
    const both = ShaderLib.physical.vertexShader + ShaderLib.physical.fragmentShader;
    const missing = [...anchors].filter((a) => !both.includes(a));
    expect(missing).toEqual([]);
  });

  // Node graphs and the potion liquid work in DDB units: the geometry's scale comes from the
  // ddbModelScale uniform (Dice So Nice's constant by default, Polyhedron's die's own otherwise).
  it("take the model scale of node graph and liquid shaders from a uniform", () => {
    const modelScale = { value: 2.5 };
    const time = { value: 0 };
    const node = physical();
    patchShader(node, { userData: { ddb: { node: { textures: [], fragment: "", vertex: "" }, nodeTextures: {}, modelScale, time } } });
    expect(node.uniforms.ddbModelScale).toBe(modelScale);
    expect(node.vertexShader).toContain("vDdbNodeP = position / ddbModelScale;");
    expect(node.fragmentShader).toContain("uniform float ddbModelScale;");

    const liquid = physical();
    const ddb = { liquid: { u_Cut: { value: 1 } }, dieSize: { value: 1.2 }, wobbleX: { value: 0 }, wobbleZ: { value: 0 }, time };
    patchShader(liquid, { userData: { ddb } });
    expect((liquid.uniforms.ddbModelScale as { value: number }).value).toBeGreaterThan(0); // Dice So Nice's
    expect(liquid.vertexShader).toContain("length(modelMatrix[0].xyz) * ddbModelScale / ddbDieSize");
  });
});
