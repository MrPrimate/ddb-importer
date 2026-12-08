// @vitest-environment jsdom
/**
 * An item whose pool comes only from its enricher's override (DDB sends no limitedUse and the text
 * gives none) gets it after the activities are built; DDBItem._reconcileDeferredItemConsumption then
 * gives the activities that skipped an item-use target for want of a pool the target they would have
 * had. Built on real DDB payloads from the private audit fixture submodule (tests/audit/fixtures/items),
 * as a munch and as a character import, both without DDB's limitedUse: a real munch passes the item
 * list's (the Lucky Foot's carries one), so the munch route stands for a record DDB sends none for.
 * Skips when the submodule is not populated.
 */
import fs from "node:fs";
import path from "node:path";

const FIXTURE_DIR = path.resolve(__dirname, "../../audit/fixtures/items");
// non-literal so `tsc` does not resolve the private submodule on CI checkouts where it is empty
const HARNESS_MODULE = "../../audit/_classAuditHarness";

// definition ids are only unique per entity type, so items are picked by DDB's definitionKey
const LUCKY_FOOT = "112130694:11914390";
const WYRMREAVER_GAUNTLETS = "112130694:7102445";
const WANTED = [LUCKY_FOOT, WYRMREAVER_GAUNTLETS];

function fixturesPresent(): boolean {
  try {
    return fs.readdirSync(FIXTURE_DIR).some((f) => f.endsWith(".json"));
  } catch {
    return false;
  }
}

/** Pull the first fixture definition for each wanted definition key. */
function findDefinitions(): Map<string, any> {
  const found = new Map<string, any>();
  const files = fs.readdirSync(FIXTURE_DIR).filter((f) => f.endsWith(".json")).sort();
  for (const file of files) {
    if (found.size === WANTED.length) break;
    const payload = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, file), "utf-8"));
    for (const item of payload.data?.items ?? []) {
      if (WANTED.includes(item.definitionKey) && !found.has(item.definitionKey)) found.set(item.definitionKey, item);
    }
  }
  return found;
}

describe.skipIf(!fixturesPresent())("item activities built before the enricher's pool", () => {
  const built = { munch: new Map<string, any>(), character: new Map<string, any>() };

  const importItems = async (compendium: boolean): Promise<Map<string, any>> => {
    const { default: DDBCharacter } = await import("../../../src/parser/DDBCharacter");
    const { SystemHelpers } = await import("../../../src/parser/lib/_module");
    const inventory = [...findDefinitions().values()].map((definition, index) => ({
      chargesUsed: 0,
      definitionId: 0,
      definitionTypeId: 0,
      displayAsAttack: null,
      entityTypeId: definition.entityTypeId,
      equipped: false,
      id: index + 1,
      isAttuned: false,
      quantity: 1,
      definition,
      limitedUse: null,
    }));
    const ddbCharacter = new DDBCharacter();
    ddbCharacter.raw.character = {
      system: SystemHelpers.getTemplate("character"),
      type: "character",
      name: "",
      flags: {
        ddbimporter: {
          compendium,
          dndbeyond: {
            effectAbilities: {},
            totalLevels: 0,
            proficiencies: [],
            proficienciesIncludingEffects: [],
            characterValues: [],
          },
        },
      },
    } as any;
    ddbCharacter.source = {
      success: true,
      ddb: {
        character: {
          classes: [],
          race: { racialTraits: [] },
          characterValues: [],
          inventory,
          customItems: null,
          options: { class: [], race: [], feat: [] },
          spells: { item: [] },
          modifiers: { race: [], class: [], background: [], feat: [], item: [], condition: [] },
          feats: [],
        },
      },
    } as any;
    ddbCharacter.raw.itemSpells = [];
    const docs = new Map<string, any>();
    for (const doc of await ddbCharacter.getInventory()) {
      docs.set(`${doc.flags?.ddbimporter?.entityTypeId}:${doc.flags?.ddbimporter?.definitionId}`, doc);
    }
    return docs;
  };

  beforeAll(async () => {
    const harness = await import(HARNESS_MODULE);
    harness.installDDBImporterGlobalStub();
    harness.installCompendiumStub({ spellNames: [], spellIndex: true, spellLevels: {} });
    await harness.setupClassAuditEnvironment();
    built.munch = await importItems(true);
    built.character = await importItems(false);
  }, 120_000);

  const consumption = (doc: any): Record<string, string[]> => Object.fromEntries(
    Object.values(doc.system.activities).map((activity: any) => [
      activity.name,
      (activity.consumption?.targets ?? []).map((target: any) => `${target.type}:${target.value}`),
    ]),
  );

  for (const route of ["munch", "character"] as const) {
    it(`spends the Lucky Foot's one use on its reroll (${route})`, () => {
      const doc = built[route].get(LUCKY_FOOT);
      expect(doc, "Lucky Foot fixture").toBeDefined();
      expect(String(doc.system.uses.max)).toBe("1");
      expect(consumption(doc)).toEqual({ Reroll: ["itemUses:1"] });
    });

    it(`leaves free an activity the override's func clears: the Wyrmreaver Gauntlets' Spectral Shove (${route})`, () => {
      const doc = built[route].get(WYRMREAVER_GAUNTLETS);
      expect(doc, "Wyrmreaver Gauntlets fixture").toBeDefined();
      expect(consumption(doc)).toMatchObject({ "Spectral Shove": [], "Invoke the Runes": ["itemUses:1"] });
    });
  }
});
