import { HOST, LIB_ID, STORE, configure, asset, settingKey, environmentUrls, overridesUrls } from "../../vendor/dice-ddb-nice/config.mjs";
import { systemId, normaliseSet, DIE_TYPES } from "../../vendor/dice-ddb-nice/sets.mjs";

describe("dice library host config", () => {
  const saved = { ...HOST };
  afterEach(() => configure(saved));

  it("defaults to the store and the library's own id", () => {
    expect(HOST.moduleId).toBe(LIB_ID);
    expect(HOST.roots).toEqual([STORE]);
    expect(STORE).toEqual({ root: "ddb-dice", bundles: "ddb-dice/bundles" });
  });

  it("builds asset URLs from the host's asset root", () => {
    configure({ assetRoot: "modules/ddb-importer/vendor/dice-ddb-nice/" });
    expect(asset("templates/picker.hbs")).toBe("modules/ddb-importer/vendor/dice-ddb-nice/templates/picker.hbs");
  });

  it("prefixes setting keys for the host", () => {
    configure({ moduleId: "ddb-importer", settingsPrefix: "dice-" });
    expect(settingKey("toneMapping")).toBe("dice-toneMapping");
  });

  it("looks for the environment and overrides in every root, in order", () => {
    configure({ roots: [{ root: "modules/x/ddb-cache", bundles: "modules/x/ddb-cache", environment: "common/environment.jpg" }, STORE] });
    expect(environmentUrls()).toEqual(["modules/x/ddb-cache/common/environment.jpg", "ddb-dice/images/common/environment.jpg"]);
    expect(overridesUrls()).toEqual(["modules/x/ddb-cache/tray-overrides.json", "ddb-dice/tray-overrides.json"]);
  });
});

describe("dice set ids", () => {
  it("are the same whichever module hosts the library", () => {
    configure({ moduleId: "ddb-importer" });
    expect(systemId("blacksmith/bronze")).toBe(`${LIB_ID}-blacksmith-bronze`);
    configure({ moduleId: LIB_ID });
  });

  it("have no dots and ignore manifest*.json names", () => {
    expect(systemId("a.b/c", "manifest-v2.json")).toBe(`${LIB_ID}-a-b-c`);
    expect(systemId("basic", "default-contrast.json")).toBe(`${LIB_ID}-basic-default-contrast`);
    expect(systemId("basic", "default.json")).not.toBe(systemId("basic", "default-contrast.json"));
  });

  it("default the manifest file name", () => {
    expect(normaliseSet({ id: "1", path: "p" })).toEqual({ id: "1", path: "p", manifest: "manifest.json" });
    expect(normaliseSet({ id: "1", path: "p", manifest: "m.json" }).manifest).toBe("m.json");
  });

  it("cover the seven dice", () => {
    expect(DIE_TYPES).toEqual(["d4", "d6", "d8", "d10", "d12", "d20", "d100"]);
  });
});
