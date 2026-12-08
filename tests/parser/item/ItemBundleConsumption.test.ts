// @vitest-environment jsdom
/**
 * DDB counts bundled gear by the piece (a bag of 1,000 ball bearings is quantity 1,000), and that count
 * syncs back to DDB, so it stays; gear used a bag at a time spends a bag's worth of its own quantity
 * instead of one use (or what is left of a smaller stack), so a second bag in the stack is a second
 * spill. Built on real DDB payloads from the private audit fixture submodule
 * (tests/audit/fixtures/items). Skips when the submodule is not populated.
 */
import { findItemDefinitions, importFixtureItems, itemFixturesPresent, setupItemFixtureEnvironment } from "./_itemFixtures";

// definition ids are only unique per entity type, so items are picked by DDB's definitionKey
const BALL_BEARINGS = "2103445194:406";
const BALL_BEARINGS_2014 = "2103445194:21";
const CALTROPS = "2103445194:497";
const CALTROPS_2014 = "2103445194:30";
const WANTED = [BALL_BEARINGS, BALL_BEARINGS_2014, CALTROPS, CALTROPS_2014];
// a bag, or the rest of a smaller stack; an empty one still costs one, so dnd5e refuses it
const BAG = (size: number) => `max(1, min(${size}, @item.quantity))`;

describe.skipIf(!itemFixturesPresent())("bundled gear spends a bag's worth of its own quantity", () => {
  let built = new Map<string, any>();

  beforeAll(async () => {
    await setupItemFixtureEnvironment();
    built = await importFixtureItems([...findItemDefinitions(WANTED).values()], true);
  }, 120_000);

  const targets = (key: string) => {
    const doc = built.get(key);
    expect(doc, key).toBeDefined();
    return Object.values(doc.system.activities)
      .filter((activity: any) => activity.consumption.targets.length > 0)
      .map((activity: any) => [activity.name, activity.consumption.targets.map((target: any) => [target.type, target.target, `${target.value}`])]);
  };

  it.each([
    [BALL_BEARINGS, 1000, [["Spill Ball Bearings", BAG(1000)], ["Recover Ball Bearings", "-1000"]]],
    [BALL_BEARINGS_2014, 1000, [["Spill Ball Bearings", BAG(1000)]]],
    [CALTROPS, 20, [["Spread Caltrops", BAG(20)]]],
    [CALTROPS_2014, 20, [["Spread Caltrops", BAG(20)]]],
  ])("%s keeps DDB's piece count and spends its own stack by the bag", (key, quantity, expected) => {
    const doc = built.get(key);
    expect(doc.system.quantity).toBe(quantity);
    expect(targets(key)).toEqual(expected.map(([name, value]) => [name, [["material", doc.system.identifier, value]]]));
    // no item use to spend, and the empty stack stays for its placed area
    expect(doc.system.uses.max).toBe("");
    expect(doc.system.uses.autoDestroy).toBe(false);
  });
});
