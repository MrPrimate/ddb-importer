import { isItemFlavouredActorSpell, isItemFlavouredSpell, itemFlavouredSpellRepair } from "../../../src/hooks/ready/migration/migration_7_6_5_itemSpells";

// Invented spells shaped like the copies an older character import wrote from an item's DDB entry.
const itemUse = { type: "itemUses", target: "", value: "1" };

function broken(overrides: Record<string, any> = {}): any {
  return {
    type: "spell",
    system: {
      level: 3,
      method: "atwill",
      prepared: 2,
      uses: { spent: null, max: "", recovery: [] },
      activities: {
        castEmberBurstIII: {
          consumption: { spellSlot: false, targets: [itemUse] },
          duration: { units: "inst", override: false },
          save: { dc: { calculation: "", formula: "15" } },
        },
        addEmberEchoIIIII: {
          consumption: { spellSlot: false, targets: [itemUse] },
          duration: { units: "inst", override: true },
        },
        addEmberWaveIIIII: {
          consumption: { spellSlot: false, targets: [itemUse] },
          duration: { units: "minute", override: false },
          save: { dc: { calculation: "spellcasting", formula: "" } },
        },
      },
    },
    flags: { ddbimporter: { dndbeyond: { lookup: "generic", castAtLevel: 5, level: 5 } } },
    ...overrides,
  };
}

describe("item-flavoured spell repair (7.6.5)", () => {
  it("finds the at-will generic spell that spends uses it does not have", () => {
    expect(isItemFlavouredSpell(broken())).toBe(true);
  });

  it("leaves spells that spend their own uses, other lookups, cantrips and normal spells alone", () => {
    const withUses = broken();
    withUses.system.uses.max = "3";
    expect(isItemFlavouredSpell(withUses)).toBe(false);
    const classSpell = broken();
    classSpell.flags.ddbimporter.dndbeyond.lookup = "classSpell";
    expect(isItemFlavouredSpell(classSpell)).toBe(false);
    const cantrip = broken();
    cantrip.system.level = 0;
    expect(isItemFlavouredSpell(cantrip)).toBe(false);
    const normal = broken();
    normal.system.method = "spell";
    expect(isItemFlavouredSpell(normal)).toBe(false);
    expect(isItemFlavouredSpell({ type: "feat" })).toBe(false);
    expect(itemFlavouredSpellRepair(normal)).toBeNull();
  });

  it("restores the spell muncher's shape: a normal spell whose casts spend a slot", () => {
    const update = itemFlavouredSpellRepair(broken(), 0)!;
    expect(update).toMatchObject({
      "system.method": "spell",
      "system.prepared": 0,
      "flags.ddbimporter.dndbeyond.castAtLevel": null,
      "flags.ddbimporter.dndbeyond.level": null,
      "system.activities.castEmberBurstIII.consumption.targets": [],
      "system.activities.castEmberBurstIII.consumption.spellSlot": true,
      "system.activities.castEmberBurstIII.save.dc": { calculation: "spellcasting", formula: "" },
      "system.activities.addEmberWaveIIIII.consumption.spellSlot": true,
    });
    // a spellcasting DC already right is not touched
    expect(update["system.activities.addEmberWaveIIIII.save.dc"]).toBeUndefined();
  });

  it("keeps a slot-free follow-up free: an instantaneous override, or one marked as consuming nothing", () => {
    const update = itemFlavouredSpellRepair(broken())!;
    expect(update["system.activities.addEmberEchoIIIII.consumption.spellSlot"]).toBe(false);
    expect(update["system.activities.addEmberEchoIIIII.consumption.targets"]).toEqual([]);
    const marked = broken();
    marked.flags.ddbimporter.ignoredConsumptionActivityIds = ["addEmberWaveIIIII"];
    expect(itemFlavouredSpellRepair(marked)!["system.activities.addEmberWaveIIIII.consumption.spellSlot"]).toBe(false);
  });

  it("repairs an item's at-will copy too: only its method and prepared state", () => {
    const atWill = broken();
    for (const activity of Object.values(atWill.system.activities) as any[]) activity.consumption = { spellSlot: true, targets: [] };
    delete atWill.system.activities.castEmberBurstIII.save;
    const update = itemFlavouredSpellRepair(atWill, 0)!;
    expect(update).toMatchObject({ "system.method": "spell", "system.prepared": 0 });
    expect(Object.keys(update).some((key) => key.includes("consumption"))).toBe(false);
  });

  it("keeps any other consumption target", () => {
    const other = broken();
    other.system.activities.castEmberBurstIII.consumption.targets = [itemUse, { type: "material", target: "ruby" }];
    expect(itemFlavouredSpellRepair(other)!["system.activities.castEmberBurstIII.consumption.targets"]).toEqual([{ type: "material", target: "ruby" }]);
  });

  it("leaves a monster's own at-will spell alone on an actor, repairing only an item's copy", () => {
    // the monster parser copies a compendium spell at will, spending nothing and with no uses
    const monsterAtWill = broken();
    for (const activity of Object.values(monsterAtWill.system.activities) as any[]) {
      activity.consumption = { spellSlot: true, targets: [] };
    }
    expect(isItemFlavouredSpell(monsterAtWill)).toBe(true);
    expect(isItemFlavouredActorSpell(monsterAtWill)).toBe(false);
    expect(itemFlavouredSpellRepair(monsterAtWill, 0, { onActor: true })).toBeNull();
    // an item's copy that spends the missing uses, or a copy cached for an item cast, is repaired
    expect(isItemFlavouredActorSpell(broken())).toBe(true);
    const cached = { ...monsterAtWill, flags: { ...monsterAtWill.flags, dnd5e: { cachedFor: "Actor.a.Item.b.Activity.c" } } };
    expect(isItemFlavouredActorSpell(cached)).toBe(true);
    expect(itemFlavouredSpellRepair(cached, 0, { onActor: true })).toMatchObject({ "system.method": "spell" });
  });
});
