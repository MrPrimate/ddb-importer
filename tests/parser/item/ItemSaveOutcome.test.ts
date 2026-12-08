// @vitest-environment jsdom
/**
 * An item's own save deals half damage on a success only when its text says so: dnd5e reads a blank
 * outcome as half, so DDBItem sets the primary save's `damage.onSave` from the text ("succeed or take"
 * is none). Where half wording follows another of the item's saves, the outcome stays blank. Built on
 * real DDB payloads from the private audit fixture submodule (tests/audit/fixtures/items). Skips when
 * the submodule is not populated.
 */
import { findItemDefinitions, importFixtureItems, itemFixturesPresent, setupItemFixtureEnvironment } from "./_itemFixtures";

// definition ids are only unique per entity type, so items are picked by DDB's definitionKey
const POTION_OF_POISON = "112130694:9228937";
const DUST_OF_DRYNESS = "112130694:9228523";
const SKYLIT_GREAVES = "112130694:9445503";
const WANTED = [POTION_OF_POISON, DUST_OF_DRYNESS, SKYLIT_GREAVES];

describe.skipIf(!itemFixturesPresent())("an item's own save outcome", () => {
  let built = new Map<string, any>();

  beforeAll(async () => {
    await setupItemFixtureEnvironment();
    built = await importFixtureItems([...findItemDefinitions(WANTED).values()], true);
  }, 120_000);

  const outcomes = (key: string): string[] => {
    const doc = built.get(key);
    expect(doc, key).toBeDefined();
    return Object.values(doc.system.activities)
      .filter((activity: any) => activity.type === "save")
      .map((activity: any) => activity.damage?.onSave ?? "");
  };

  it("deals nothing on a success when the text has no half", () => {
    expect(outcomes(POTION_OF_POISON)).toEqual(["none"]);
  });

  it("halves on a success when the text says so", () => {
    expect(outcomes(DUST_OF_DRYNESS)).toEqual(["half"]);
  });

  it("leaves dnd5e's default when half wording follows another save", () => {
    expect(outcomes(SKYLIT_GREAVES)[0]).toBe("");
  });
});
