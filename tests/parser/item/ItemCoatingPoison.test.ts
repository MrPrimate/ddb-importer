// @vitest-environment jsdom
/**
 * A coating poison spends its vial on the coat, an enchantment of a weapon or of ammunition, and its
 * roll is the enchantment's rider rather than a use of the vial. Built on real DDB payloads from the
 * private audit fixture submodule (tests/audit/fixtures/items). Skips when the submodule is not
 * populated.
 */
import { findItemDefinitions, importFixtureItems, itemFixturesPresent, setupItemFixtureEnvironment } from "./_itemFixtures";

// definition ids are only unique per entity type, so items are picked by DDB's definitionKey
const BASIC_POISON = "2103445194:398";
const BASIC_POISON_2014 = "2103445194:68";

describe.skipIf(!itemFixturesPresent())("coating poisons enchant a weapon or ammunition", () => {
  let built = new Map<string, any>();

  beforeAll(async () => {
    await setupItemFixtureEnvironment();
    built = await importFixtureItems([...findItemDefinitions([BASIC_POISON, BASIC_POISON_2014]).values()], true);
  }, 120_000);

  it.each([
    [BASIC_POISON, "bonus", "damage", "Poison Damage"],
    [BASIC_POISON_2014, "action", "save", "Poison Save"],
  ])("%s coats for a minute and rides its poison on the coated item", (key, activation, riderType, riderName) => {
    const doc = built.get(key);
    expect(doc, key).toBeDefined();
    const activities = Object.values(doc.system.activities) as any[];
    expect(activities.map((activity) => activity.type).sort()).toEqual(["enchant", "enchant", riderType].sort());

    const coats = activities.filter((activity) => activity.type === "enchant");
    expect(coats.map((activity) => activity.restrictions.type).sort()).toEqual(["consumable", "weapon"]);
    expect(coats.find((activity) => activity.restrictions.type === "consumable").restrictions.categories).toEqual(["ammo"]);
    for (const coat of coats) {
      expect(coat.activation.type).toBe(activation);
      expect(coat.restrictions.allowMagical).toBe(true);
      expect(coat.duration).toMatchObject({ value: "1", units: "minute" });
      expect(coat.consumption.targets).toEqual([
        expect.objectContaining({ type: "material", target: doc.system.identifier, value: "1" }),
      ]);
    }

    const rider = activities.find((activity) => activity.type === riderType);
    expect(rider.name).toBe(riderName);
    expect(rider.consumption.targets).toEqual([]);
    expect(rider.damage.parts).toEqual([expect.objectContaining({ number: 1, denomination: 4, types: ["poison"] })]);
    if (riderType === "save") {
      expect(rider.save.ability).toEqual(["con"]);
      expect(rider.save.dc.formula).toBe("10");
      expect(rider.damage.onSave).toBe("none");
    }

    // one enchantment for both coats, carrying the rider and no magic
    const enchantments = doc.effects.filter((effect: any) => effect.type === "enchantment");
    expect(enchantments).toHaveLength(1);
    expect(enchantments[0].system.magical).toBe(false);
    expect(enchantments[0].flags.ddbimporter.activityRiders).toEqual([rider._id]);
    // the limits hooks/init/coatingEnchantment.ts enforces: one weapon, the 2014 one slashing or piercing
    expect(enchantments[0].flags.ddbimporter.coating).toEqual({
      weapon: { maxQuantity: 1, ...(riderType === "save" ? { damageTypes: ["piercing", "slashing"] } : {}) },
      consumable: { maxQuantity: 3 },
    });
    for (const coat of coats) {
      expect(coat.effects.map((effect: any) => effect._id)).toEqual([enchantments[0]._id]);
    }

    // the empty vial stays rather than vanishing before its coat applies
    expect(doc.system.uses.max).toBe("");
    expect(doc.system.uses.autoDestroy).toBe(false);
  });
});
