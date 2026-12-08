// @vitest-environment jsdom
/**
 * Dynamite throws a bundle of bound sticks from its own stack, its damage and radius growing per stick,
 * and the Grenade Launcher fires a grenade carried with it, spending that grenade. Built on real DDB
 * payloads from the private audit fixture submodule (tests/audit/fixtures/items). Skips when the
 * submodule is not populated.
 */
import { findItemDefinitions, importFixtureItems, itemFixturesPresent, setupItemFixtureEnvironment } from "./_itemFixtures";

// definition ids are only unique per entity type, so items are picked by DDB's definitionKey
const DYNAMITE = "2103445194:547";
const DYNAMITE_2014 = "2103445194:200";
const LAUNCHER = "2103445194:548";
const LAUNCHER_2014 = "2103445194:203";

describe.skipIf(!itemFixturesPresent())("explosives", () => {
  let built = new Map<string, any>();

  beforeAll(async () => {
    await setupItemFixtureEnvironment();
    built = await importFixtureItems([...findItemDefinitions([DYNAMITE, DYNAMITE_2014, LAUNCHER, LAUNCHER_2014]).values()], true);
  }, 120_000);

  const activities = (key: string): any[] => {
    const doc = built.get(key);
    expect(doc, key).toBeDefined();
    return Object.values(doc.system.activities);
  };

  it.each([
    [DYNAMITE, "force"],
    [DYNAMITE_2014, "bludgeoning"],
  ])("%s throws a stick or a bundle from its own stack", (key, type) => {
    const doc = built.get(key);
    const [stick, bundle] = activities(key);
    expect(stick.target.template).toMatchObject({ type: "sphere", size: "5" });
    expect(stick.consumption.targets.map((target: any) => [target.type, target.target, `${target.value}`]))
      .toEqual([["material", doc.system.identifier, "1"]]);

    expect(bundle.name).toBe("Throw Bundle");
    expect(bundle.save.dc.formula).toBe("12");
    expect(bundle.damage.onSave).toBe("half");
    expect(bundle.damage.parts).toEqual([expect.objectContaining({ number: 4, denomination: 6, types: [type] })]);
    expect(bundle.damage.parts[0].scaling).toMatchObject({ mode: "whole", number: 1 });
    expect(bundle.target.template).toMatchObject({ type: "sphere", size: "min(10 + 5 * @scaling.increase, 20)" });
    // the dialog's value v spends v + 1 sticks, so 7 reaches eight (10d6), and a stack offers no more than it holds
    expect(bundle.consumption.scaling).toEqual({ allowed: true, max: "min(7, @item.quantity - 1)" });
    expect((/1 minute/).test(bundle.activation.condition)).toBe(key === DYNAMITE);
    expect(bundle.consumption.targets).toEqual([expect.objectContaining({
      type: "material", target: doc.system.identifier, value: "2", scaling: { mode: "amount", formula: "1" },
    })]);
    expect(doc.system.uses.autoDestroy).toBe(false);
    expect([stick.duration.units, bundle.duration.units]).toEqual(["inst", "inst"]);
  });

  it.each([
    [LAUNCHER, "1000", ["fragmentation-grenade", "smoke-grenade"], { value: "1", units: "minute" }],
    [LAUNCHER_2014, "120", ["grenade-fragmentation", "grenade-smoke"], { units: "spec" }],
  ])("%s fires a carried grenade of its ruleset", (key, range, grenades, smokeDuration) => {
    const [fragmentation, smoke] = activities(key);
    expect([fragmentation.name, smoke.name]).toEqual(["Fire Fragmentation Grenade", "Fire Smoke Grenade"]);
    for (const [activity, grenade] of [[fragmentation, grenades[0]], [smoke, grenades[1]]]) {
      expect(activity.range).toMatchObject({ value: range, units: "ft" });
      expect(activity.target.template).toMatchObject({ type: "sphere", size: "20", units: "ft" });
      expect(activity.consumption.targets).toEqual([expect.objectContaining({ type: "material", target: grenade, value: "1" })]);
    }
    expect(fragmentation.save.dc.formula).toBe("15");
    expect(fragmentation.damage.onSave).toBe("half");
    expect(fragmentation.damage.parts).toEqual([expect.objectContaining({ number: 5, denomination: 6, types: ["piercing"] })]);
    expect(fragmentation.duration.units).toBe("inst");
    expect(smoke.duration).toMatchObject(smokeDuration);
  });
});
