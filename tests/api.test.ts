import { API_BASE, registerApi } from "../src/api";
import DDBCharacterImporter from "../src/muncher/DDBCharacterImporter";
import CompendiumHelper from "../src/lib/CompendiumHelper";
import * as updaterCharacter from "../src/updater/character";
import { setMockModules } from "./_setup/foundryMocks";

describe("public module API (src/api.ts)", () => {
  const originalDDBImporter = (globalThis as any).DDBImporter;
  const originalActors = (game as any).actors;
  const originalDnd5e = (game as any).dnd5e;
  const originalPacks = (game as any).packs;

  afterEach(() => {
    (globalThis as any).DDBImporter = originalDDBImporter;
    (game as any).actors = originalActors;
    (game as any).dnd5e = originalDnd5e;
    (game as any).packs = originalPacks;
    vi.restoreAllMocks();
  });

  it("attaches API_BASE and DICTIONARY to globalThis.DDBImporter and the Foundry module entry", () => {
    const mod: Record<string, any> = { id: "ddb-importer", active: true };
    setMockModules({ "ddb-importer": mod as any });

    registerApi();

    expect((globalThis as any).DDBImporter).toBe(API_BASE);
    expect(mod.api).toBe(API_BASE);
    expect(mod.DICTIONARY).toBe(API_BASE.DICTIONARY);
    // Back-compat macro contract: DDBImporter.SETTINGS.STATUS.activeUpdate
    expect(typeof API_BASE.SETTINGS.STATUS.activeUpdate).toBe("function");
    expect(typeof API_BASE.effects.RegionExpiry.scanAllScenes).toBe("function");
    expect(typeof API_BASE.macros.executeMacro).toBe("function");
  });

  it("handles a missing game.modules entry gracefully without throwing", () => {
    setMockModules({});
    expect(() => registerApi()).not.toThrow();
    expect((globalThis as any).DDBImporter).toBe(API_BASE);
  });

  it("resetSecrets clears cobalt cookie and campaign settings", () => {
    const setSpy = vi.spyOn(game.settings, "set");
    API_BASE.resetSecrets();

    expect(setSpy).toHaveBeenCalledWith("ddb-importer", "cobalt-cookie-local", false);
    expect(setSpy).toHaveBeenCalledWith("ddb-importer", "cobalt-cookie", "");
    expect(setSpy).toHaveBeenCalledWith("ddb-importer", "campaign-id", "");
  });

  it("updateAllPCs.foundry only re-imports character actors with the ddbimporter flag", async () => {
    const importSpy = vi.spyOn(DDBCharacterImporter, "importCharacter").mockResolvedValue(undefined as any);
    const actors = [
      { id: "1", name: "DDB PC", type: "character", flags: { ddbimporter: {} } },
      { id: "2", name: "Manual PC", type: "character", flags: {} },
      { id: "3", name: "DDB NPC", type: "npc", flags: { ddbimporter: {} } },
    ];
    (game as any).actors = { values: () => actors.values() };

    await API_BASE.updateAllPCs.foundry();

    expect(importSpy).toHaveBeenCalledTimes(1);
    expect(importSpy).toHaveBeenCalledWith({ actor: actors[0] });
  });

  it("updateAllPCs.ddb only syncs character actors with the ddbimporter flag", async () => {
    const syncSpy = vi.spyOn(updaterCharacter, "updateDDBCharacter").mockResolvedValue([]);
    const actors = [
      { id: "1", name: "DDB PC", type: "character", flags: { ddbimporter: {} } },
      { id: "2", name: "Manual PC", type: "character", flags: {} },
      { id: "3", name: "DDB NPC", type: "npc", flags: { ddbimporter: {} } },
    ];
    (game as any).actors = { values: () => actors.values() };

    await API_BASE.updateAllPCs.ddb();

    expect(syncSpy).toHaveBeenCalledTimes(1);
    expect(syncSpy).toHaveBeenCalledWith(actors[0]);
  });

  it("migrateCompendiums migrates only unlocked DDB compendiums", () => {
    vi.spyOn(CompendiumHelper, "getCompendiumNames").mockReturnValue(["world.ddb-spells", "world.ddb-items"]);
    const migrateCompendium = vi.fn();
    (game as any).dnd5e = { ...(game as any).dnd5e, migrations: { migrateCompendium } };
    const packs = [
      { collection: "world.ddb-spells", locked: false },
      { collection: "world.ddb-items", locked: true },
      { collection: "world.unrelated", locked: false },
    ];
    (game as any).packs = packs;

    API_BASE.migrateCompendiums();

    expect(migrateCompendium).toHaveBeenCalledTimes(1);
    expect(migrateCompendium).toHaveBeenCalledWith(packs[0]);
  });
});
