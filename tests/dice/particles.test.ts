// Particle programs compiled ahead (vendor/dice-ddb-nice/particles.mjs particleProbes): one probe
// material per program a die's systems use, set up as a running system's material is.
import { particleProbes } from "../../vendor/dice-ddb-nice/particles.mjs";

class Material {
  [key: string]: unknown;
}

describe("particles: programs compiled ahead", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => new Response(JSON.stringify({ systems: [{ name: url }] }))));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("gives one probe for every plain system, keyed and drawn as running systems are", async () => {
    const info = { particles: [{ url: "a.json" }, { url: "b.json" }], shaderUrls: {} };
    const probes = await particleProbes(info, { Material });
    expect(probes).toHaveLength(1);
    const probe = probes[0] as Material & { customProgramCacheKey: () => string };
    expect(probe.customProgramCacheKey()).toBe("ddbParticle:plain");
    expect(probe).toMatchObject({ transparent: true, depthWrite: false, side: 2, toneMapped: false });
    expect(typeof probe.onBeforeCompile).toBe("function");
  });

  it("gives none for a die without particles or systems that do not load", async () => {
    expect(await particleProbes({ particles: [] }, { Material })).toEqual([]);
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new Error("offline");
    }));
    expect(await particleProbes({ particles: [{ url: "c.json" }] }, { Material })).toEqual([]);
  });
});
