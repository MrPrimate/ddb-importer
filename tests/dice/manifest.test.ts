// Manifest loading with a made-up set (no D&D Beyond files): paths resolved against the set folder,
// per-material textures, sounds, animations and the tray overrides merged in.
import { configure, HOST } from "../../vendor/dice-ddb-nice/config.mjs";
import { loadManifest, deepMerge } from "../../vendor/dice-ddb-nice/manifest.mjs";

const ORIGIN = "http://foundry.test";

// The parts of dieInfo() these tests read (manifest.mjs is untyped JavaScript).
interface MaterialInfo { props: Record<string, unknown>; textures: Record<string, string> }
interface DieInfo {
  modelUrl: string;
  textureUrls: string[];
  sounds: { trigger: string; url: string }[];
  animations: { trigger: string }[];
  materialFor: (name: string) => MaterialInfo;
}
const MANIFEST = {
  setName: "Test Set",
  resources: {
    models: { d6: "models/d6.glb" },
    textures: { base: "images/base.png", numbers: "images/numbers.png" },
    sounds: { roll: "/sounds/roll.mp3" },
    animationGroups: { fade: "animations/fade.json" },
  },
  d6: {
    modelFile: "d6",
    materials: {
      baseMat: { properties: { albedoTexture: "base", metallic: 1 } },
      numberMat: { properties: { albedoTexture: "numbers", opacityTexture: "numbers", transparencyMode: 2 } },
    },
    animations: [{ definition: "fade", triggerStart: "dieRemoved", loop: false }],
    sounds: [{ definition: "roll", triggerStart: "rollBegin" }],
  },
};
const OVERRIDES = { sets: { "07701": { d6: { materials: { baseMat: { properties: { roughness: 0.25 } } } } } } };

function serve(files: Record<string, unknown>) {
  return vi.fn(async (url: string | URL) => {
    // Relative URLs resolve against the page, as in the browser.
    const key = new URL(String(url), `${ORIGIN}/game`).pathname;
    if (!(key in files)) return { ok: false, status: 404, json: async () => null, text: async () => "" };
    const body = files[key];
    return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) };
  });
}

describe("loadManifest", () => {
  const saved = { ...HOST };
  beforeEach(() => {
    vi.stubGlobal("window", { location: { href: `${ORIGIN}/game` } });
    configure({ roots: [{ root: "ddb-dice", bundles: "ddb-dice/bundles" }] });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    configure(saved);
  });

  it("resolves a die's model, textures, sounds and animations against the set folder", async () => {
    vi.stubGlobal("fetch", serve({
      "/ddb-dice/bundles/test/set/manifest.json": MANIFEST,
      "/ddb-dice/tray-overrides.json": OVERRIDES,
    }));
    const m = await loadManifest("test/set", "manifest.json", "07701", "ddb-dice/bundles");
    expect(m.setName).toBe("Test Set");
    const d6 = m.dieInfo("d6") as unknown as DieInfo;
    expect(d6.modelUrl).toBe(`${ORIGIN}/ddb-dice/bundles/test/set/models/d6.glb`);
    const base = d6.materialFor("baseMat");
    expect(base.textures.albedoTexture).toBe(`${ORIGIN}/ddb-dice/bundles/test/set/images/base.png`);
    // The tray override for this set id is merged into the manifest.
    expect(base.props.roughness).toBe(0.25);
    expect(base.props.metallic).toBe(1);
    expect(d6.materialFor("numberMat").textures.opacityTexture).toBe(`${ORIGIN}/ddb-dice/bundles/test/set/images/numbers.png`);
    // Root-relative paths resolve from the site root, as on media.dndbeyond.com/dice/.
    expect(d6.sounds).toEqual([{ trigger: "rollBegin", url: `${ORIGIN}/sounds/roll.mp3` }]);
    expect(d6.animations.map((a) => a.trigger)).toEqual(["dieRemoved"]);
    expect(d6.textureUrls).toEqual(expect.arrayContaining([base.textures.albedoTexture]));
    expect(m.dieInfo("d20")).toBeNull();
  });

  it("fails clearly when the manifest is missing", async () => {
    vi.stubGlobal("fetch", serve({}));
    await expect(loadManifest("missing/set", "manifest.json", null, "ddb-dice/bundles")).rejects.toThrow(/manifest 404/);
  });
});

describe("deepMerge", () => {
  it("merges objects and arrays by key and index, skipping undefined", () => {
    expect(deepMerge({}, { a: { b: 1, c: [1, 2] } }, { a: { c: [9] }, d: undefined })).toEqual({ a: { b: 1, c: [9, 2] } });
  });
});
