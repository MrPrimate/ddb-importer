// Every set in a local dice cache, read as the dice library reads it in Foundry. D&D Beyond's files
// are not in this repository, so this only runs with DDB_DICE_CACHE pointing at a cache laid out
// as the dice-ddb-nice prototype's ddb-cache/ (registry.json, colliders/, the set folders):
//
//   DDB_DICE_CACHE=../dice-ddb-nice-prototype/ddb-cache npx vitest run tests/dice/local-cache.test.ts
import fs from "node:fs";
import path from "node:path";
import { configure, HOST } from "../../vendor/dice-ddb-nice/config.mjs";
import { loadManifest } from "../../vendor/dice-ddb-nice/manifest.mjs";
import { DIE_TYPES } from "../../vendor/dice-ddb-nice/sets.mjs";

const CACHE = process.env.DDB_DICE_CACHE ? path.resolve(process.env.DDB_DICE_CACHE) : null;
const ORIGIN = "http://foundry.test";
const MOUNT = "cache"; // the cache as Foundry would serve it

interface RegistrySet { id: string; name: string; path: string; manifest?: string }
const registry: { sets: RegistrySet[] } = CACHE && fs.existsSync(path.join(CACHE, "registry.json"))
  ? JSON.parse(fs.readFileSync(path.join(CACHE, "registry.json"), "utf8"))
  : { sets: [] };

// Serves the cache from disk under /cache/ (anything else: 404).
const fileFor = (url: string) => {
  const p = decodeURIComponent(new URL(url, `${ORIGIN}/game`).pathname);
  return p.startsWith(`/${MOUNT}/`) ? path.join(CACHE!, p.slice(MOUNT.length + 2)) : null;
};
async function diskFetch(url: string | URL) {
  const file = fileFor(String(url));
  if (!file || !fs.existsSync(file)) return { ok: false, status: 404, json: async () => null, text: async () => "" };
  const text = fs.readFileSync(file, "utf8");
  return { ok: true, status: 200, json: async () => JSON.parse(text), text: async () => text };
}

describe.skipIf(!CACHE)("local dice cache", () => {
  const saved = { ...HOST };
  beforeAll(() => {
    vi.stubGlobal("window", { location: { href: `${ORIGIN}/game` } });
    vi.stubGlobal("fetch", vi.fn(diskFetch));
    configure({ roots: [{ root: MOUNT, bundles: MOUNT }] });
  });
  afterAll(() => {
    vi.unstubAllGlobals();
    configure(saved);
  });

  it("lists sets", () => {
    expect(registry.sets.length).toBeGreaterThan(0);
  });

  it.each(registry.sets.map((s) => [s.name, s] as const))("%s: every die loads, with its model and collider", async (_name, set) => {
    const m = await loadManifest(set.path, set.manifest ?? "manifest.json", set.id, MOUNT);
    const colliders = JSON.parse(fs.readFileSync(path.join(CACHE!, "colliders", `${set.id}.json`), "utf8")).dice;
    const dice = DIE_TYPES.filter((d) => m.manifest[d]);
    expect(dice.length).toBeGreaterThan(0);
    for (const die of dice) {
      const info = m.dieInfo(die) as { modelUrl: string } | null;
      expect(info, die).toBeTruthy();
      const model = info && fileFor(info.modelUrl);
      expect(!!model && fs.existsSync(model), `${die} model ${info?.modelUrl}`).toBe(true);
      expect(colliders[die], `${die} collider`).toBeTruthy();
    }
  });
});
