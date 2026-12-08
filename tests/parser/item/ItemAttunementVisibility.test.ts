// @vitest-environment jsdom
/**
 * An unattuned item's magic does not work: DDBItem gates the parser's own non-attack activities on an
 * item that requires attunement (`visibility.requireMagic`), as the enricher factory does for the
 * activities it builds, unless an enricher sets it either way. Built on real DDB payloads from the
 * private audit fixture submodule (tests/audit/fixtures/items). Skips when the submodule is not
 * populated.
 */
import fs from "node:fs";
import path from "node:path";

const FIXTURE_DIR = path.resolve(__dirname, "../../audit/fixtures/items");
// non-literal so `tsc` does not resolve the private submodule on CI checkouts where it is empty
const HARNESS_MODULE = "../../audit/_classAuditHarness";

// definition ids are only unique per entity type, so items are picked by DDB's definitionKey
const WAND_OF_PARALYSIS = "112130694:9229190";
const THORN_OF_KREN = "112130694:9625488";
const WANTED = [WAND_OF_PARALYSIS, THORN_OF_KREN];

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

describe.skipIf(!fixturesPresent())("parsed activities on an item that requires attunement", () => {
  let built = new Map<string, any>();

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
    built = await importItems(true);
  }, 120_000);

  const visibility = (doc: any): Record<string, boolean | null> => Object.fromEntries(
    Object.values(doc.system.activities).map((activity: any) => [
      `${activity.name || activity.type}`,
      activity.visibility?.requireMagic ?? null,
    ]),
  );

  it("hides the parsed save of a wand that requires attunement until it is attuned", () => {
    const doc = built.get(WAND_OF_PARALYSIS);
    expect(doc, "Wand of Paralysis fixture").toBeDefined();
    expect(visibility(doc)).toEqual({ save: true });
  });

  it("leaves attacks usable, and the save an enricher marks as usable before attunement", () => {
    const doc = built.get(THORN_OF_KREN);
    expect(doc, "The Thorn of Kren fixture").toBeDefined();
    expect(visibility(doc)).toEqual({ "save": false, "Wis Save": true, "Bite": null });
  });
});
