/**
 * Builds real DDB item payloads from the private audit fixture submodule (tests/audit/fixtures/items)
 * through the character inventory parser, as a munch (`compendium`) or a character import, for tests
 * that need the whole item build. Tests using it skip when the submodule is not populated.
 */
import fs from "node:fs";
import path from "node:path";

const FIXTURE_DIR = path.resolve(__dirname, "../../audit/fixtures/items");
// non-literal so `tsc` does not resolve the private submodule on CI checkouts where it is empty
const HARNESS_MODULE = "../../audit/_classAuditHarness";

export function itemFixturesPresent(): boolean {
  try {
    return fs.readdirSync(FIXTURE_DIR).some((f) => f.endsWith(".json"));
  } catch {
    return false;
  }
}

/** The first fixture definition for each wanted DDB definitionKey (ids are only unique per entity type). */
export function findItemDefinitions(definitionKeys: string[]): Map<string, any> {
  const found = new Map<string, any>();
  const files = fs.readdirSync(FIXTURE_DIR).filter((f) => f.endsWith(".json")).sort();
  for (const file of files) {
    if (found.size === definitionKeys.length) break;
    const payload = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, file), "utf-8"));
    for (const item of payload.data?.items ?? []) {
      if (definitionKeys.includes(item.definitionKey) && !found.has(item.definitionKey)) found.set(item.definitionKey, item);
    }
  }
  return found;
}

/** The audit harness's globals and compendium stubs, for a beforeAll. */
export async function setupItemFixtureEnvironment(): Promise<void> {
  const harness = await import(HARNESS_MODULE);
  harness.installDDBImporterGlobalStub();
  harness.installCompendiumStub({ spellNames: [], spellIndex: true, spellLevels: {} });
  await harness.setupClassAuditEnvironment();
}

/**
 * The built items, keyed `entityTypeId:definitionId`. `quantity` gives a character row's own count
 * (DDB's 0 for a used-up stack); by default each row holds a bundle, as the muncher's inventory does.
 */
export async function importFixtureItems(
  definitions: any[],
  compendium: boolean,
  quantity?: (definition: any) => number,
): Promise<Map<string, any>> {
  const { default: DDBCharacter } = await import("../../../src/parser/DDBCharacter");
  const { SystemHelpers } = await import("../../../src/parser/lib/_module");
  const inventory = definitions.map((definition, index) => ({
    chargesUsed: 0,
    definitionId: 0,
    definitionTypeId: 0,
    displayAsAttack: null,
    entityTypeId: definition.entityTypeId,
    equipped: false,
    id: index + 1,
    isAttuned: false,
    // a bundle by the piece, as the muncher's inventory (DDBItemsImporter.getCharacterInventory)
    quantity: quantity ? quantity(definition) : definition.bundleSize ? definition.bundleSize : 1,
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
}
