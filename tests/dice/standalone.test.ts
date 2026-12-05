// The standalone dice-ddb-nice module: its build (tools/build-dice-module.mjs), its entry
// (standalone.mjs) and its store-only picker source.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildDiceModule, BUILD_MARKER, MODULE_ID } from "../../tools/build-dice-module.mjs";

vi.mock("../../vendor/dice-ddb-nice/index.mjs", () => ({ startDdbDice: vi.fn(() => ({ started: true })) }));

describe("dice-ddb-nice module build", () => {
  let out: string;
  let files: string[];
  beforeAll(() => {
    out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "dice-build-")), MODULE_ID);
    files = buildDiceModule({ out, version: "1.2.3" });
  });
  afterAll(() => fs.rmSync(path.dirname(out), { recursive: true, force: true }));

  it("writes a manifest for the module, recommending the dice modules and libWrapper", () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(out, "module.json"), "utf8"));
    expect(manifest.id).toBe(MODULE_ID);
    expect(manifest.version).toBe("1.2.3");
    const recommends = manifest.relationships.recommends.map((r: { id: string }) => r.id).sort();
    expect(recommends).toEqual(["dice-so-nice", "lib-wrapper", "polyhedron-3d-dice"]);
    expect(manifest.relationships.requires).toBeUndefined();
    for (const f of [...manifest.esmodules, ...manifest.styles]) expect(fs.existsSync(path.join(out, f)), f).toBe(true);
  });

  it("ships the library and nothing else (no D&D Beyond assets)", () => {
    expect(files).toContain("standalone.mjs");
    expect(files).toContain("index.mjs");
    expect(files).toContain("templates/picker.hbs");
    expect(files).toContain("derive/template.json");
    expect(files.filter((f) => !(/\.(mjs|json|hbs|css|md)$/).test(f))).toEqual([]);
  });

  it("leaves out the guide for working on the library", () => {
    expect(files).toContain("README.md");
    expect(files).not.toContain("CONTRIBUTING.md");
  });

  it("rebuilds over its own previous build, which it marks", () => {
    expect(fs.existsSync(path.join(out, BUILD_MARKER))).toBe(true);
    expect(files).not.toContain(BUILD_MARKER);
    expect(buildDiceModule({ out, version: "1.2.4" })).toEqual(files);
  });

  it("refuses a folder whose module.json has the module's id but that it did not build", () => {
    // The dice-ddb-nice prototype checkout looks like this.
    const checkout = fs.mkdtempSync(path.join(os.tmpdir(), "dice-prototype-"));
    fs.writeFileSync(path.join(checkout, "module.json"), JSON.stringify({ id: MODULE_ID }));
    try {
      expect(() => buildDiceModule({ out: checkout, version: "1.2.3" })).toThrow("refusing to delete it");
      expect(fs.existsSync(path.join(checkout, "module.json"))).toBe(true);
    } finally {
      fs.rmSync(checkout, { recursive: true, force: true });
    }
  });

  it("refuses to empty a folder that is not one of its builds, or holds the checkout", () => {
    const other = fs.mkdtempSync(path.join(os.tmpdir(), "dice-other-"));
    fs.writeFileSync(path.join(other, "keep.txt"), "mine");
    try {
      expect(() => buildDiceModule({ out: other, version: "1.2.3" })).toThrow("refusing to delete it");
      expect(fs.readFileSync(path.join(other, "keep.txt"), "utf8")).toBe("mine");
    } finally {
      fs.rmSync(other, { recursive: true, force: true });
    }
    expect(() => buildDiceModule({ out: path.resolve(import.meta.dirname, "../.."), version: "1.2.3" })).toThrow("holds this checkout");
  });
});

describe("standalone entry", () => {
  const modules = new Map<string, { active: boolean; api?: unknown }>();
  beforeEach(() => {
    modules.clear();
    modules.set(MODULE_ID, { active: true });
    vi.stubGlobal("Hooks", { once: vi.fn() });
    vi.stubGlobal("game", { modules: { get: (id: string) => modules.get(id) } });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("starts the library on the store when ddb-importer is not active", async () => {
    const { init } = await import("../../vendor/dice-ddb-nice/standalone.mjs");
    const { startDdbDice } = await import("../../vendor/dice-ddb-nice/index.mjs");
    vi.mocked(startDdbDice).mockClear();
    expect(init()).toEqual({ started: true });
    expect(startDdbDice).toHaveBeenCalledTimes(1);
    const options = vi.mocked(startDdbDice).mock.calls[0][0] as { moduleId: string; assetRoot: string; source: () => { canDownload: boolean } };
    expect(options.moduleId).toBe(MODULE_ID);
    expect(options.assetRoot).toBe(`modules/${MODULE_ID}`);
    expect(options.source().canDownload).toBe(false);
    expect(modules.get(MODULE_ID)!.api).toEqual({ started: true });
  });

  it("does nothing when ddb-importer is active", async () => {
    modules.set("ddb-importer", { active: true });
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    const { init } = await import("../../vendor/dice-ddb-nice/standalone.mjs");
    const { startDdbDice } = await import("../../vendor/dice-ddb-nice/index.mjs");
    vi.mocked(startDdbDice).mockClear();
    expect(init()).toBeNull();
    expect(startDdbDice).not.toHaveBeenCalled();
    log.mockRestore();
  });
});

describe("store picker source", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("lists the sets of the store's registry as owned and downloaded", async () => {
    const { StoreSource } = await import("../../vendor/dice-ddb-nice/picker/sources.mjs");
    vi.stubGlobal("fetch", vi.fn(async (url: string) => ({
      ok: url === "ddb-dice/registry.json",
      json: async () => ({ sets: [
        { id: "00402", name: "Ekon", path: "battle-for-beyond/ekon", manifest: "manifest.json", familyName: "Battle for Beyond", setName: "Ekon", avatarUrl: "https://example.test/ekon.png" },
        { id: "00101", name: "Bronze", path: "blacksmith/bronze" },
      ] }),
    })));
    const source = new StoreSource();
    expect(source.canDownload).toBe(false);
    const sets = await source.listSets();
    expect(sets.map((s: { id: string }) => s.id)).toEqual(["00101", "00402"]);
    expect(sets[0]).toMatchObject({ bundlePath: "blacksmith/bronze", manifest: "manifest.json", owned: true, downloaded: true, familyName: "Downloaded dice" });
    expect(sets[1]).toMatchObject({ familyName: "Battle for Beyond", name: "Ekon", avatarUrl: "https://example.test/ekon.png" });
    await expect(source.downloadSet()).rejects.toThrow(/ddb-importer/);
  });

  it("lists nothing when the store has no registry", async () => {
    const { StoreSource } = await import("../../vendor/dice-ddb-nice/picker/sources.mjs");
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, json: async () => null })));
    expect(await new StoreSource().listSets()).toEqual([]);
  });
});
