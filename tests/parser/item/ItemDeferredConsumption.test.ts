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
import { findItemDefinitions, importFixtureItems, itemFixturesPresent, setupItemFixtureEnvironment } from "./_itemFixtures";

// definition ids are only unique per entity type, so items are picked by DDB's definitionKey
const LUCKY_FOOT = "112130694:11914390";
const WYRMREAVER_GAUNTLETS = "112130694:7102445";
const WANTED = [LUCKY_FOOT, WYRMREAVER_GAUNTLETS];

describe.skipIf(!itemFixturesPresent())("item activities built before the enricher's pool", () => {
  const built = { munch: new Map<string, any>(), character: new Map<string, any>() };

  const importItems = (compendium: boolean) => importFixtureItems([...findItemDefinitions(WANTED).values()], compendium);

  beforeAll(async () => {
    await setupItemFixtureEnvironment();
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
