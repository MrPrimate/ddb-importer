vi.mock("../../src/lib/CompendiumHelper", () => ({
  default: {
    getCompendiumLabel: vi.fn(() => "world.ddb-items"),
    getCompendiumType: vi.fn(),
    getCompendium: vi.fn(),
  },
}));

import DDBItemImporter from "../../src/lib/DDBItemImporter";

function makeItem({ activities = {}, flags = {} }: {
  activities?: Record<string, any>;
  flags?: Record<string, any>;
} = {}) {
  return {
    name: "Experimental Elixir",
    type: "feat",
    flags: { ddbimporter: flags },
    system: { activities },
  } as any;
}

function makeActivity({ id, name, max = "3", spent = 0 }: {
  id: string;
  name: string;
  max?: string | null;
  spent?: number | null;
}) {
  return { _id: id, name, uses: { max, spent } };
}

describe("DDBItemImporter.retainFlagValue", () => {

  it("prefers the freshly parsed item flag over the existing document", () => {
    const item = makeItem({ flags: { retainUseSpent: true } });
    expect(DDBItemImporter.retainFlagValue<boolean>({ retainUseSpent: false } as any, item, "retainUseSpent"))
      .toBe(true);
  });

  it("falls back to the existing document flag when the parse did not set one", () => {
    const item = makeItem();
    expect(DDBItemImporter.retainFlagValue<boolean>({ retainUseSpent: true } as any, item, "retainUseSpent"))
      .toBe(true);
  });

  it("falls back when the parsed flag is falsy", () => {
    const item = makeItem({ flags: { retainUseSpent: false } });
    expect(DDBItemImporter.retainFlagValue<boolean>({ retainUseSpent: true } as any, item, "retainUseSpent"))
      .toBe(true);
  });

  it("returns undefined when neither side carries the flag", () => {
    expect(DDBItemImporter.retainFlagValue<boolean>(undefined, makeItem(), "retainUseSpent"))
      .toBeUndefined();
  });

  it("returns the array form untouched", () => {
    const item = makeItem({ flags: { retainActivityUseSpent: ["Concoct Elixir"] } });
    expect(DDBItemImporter.retainFlagValue<string[]>(undefined, item, "retainActivityUseSpent"))
      .toEqual(["Concoct Elixir"]);
  });

});

describe("DDBItemImporter.configuredActivitySelection", () => {

  it("saves a tick as retain all", () => {
    expect(DDBItemImporter.configuredActivitySelection(["Concoct Elixir"], true)).toBe(true);
    expect(DDBItemImporter.configuredActivitySelection(undefined, true)).toBe(true);
  });

  it("keeps an enricher's list when the dialog is saved unticked", () => {
    expect(DDBItemImporter.configuredActivitySelection(["Concoct Elixir"], false)).toEqual(["Concoct Elixir"]);
  });

  it("clears retain all when unticked", () => {
    expect(DDBItemImporter.configuredActivitySelection(true, false)).toBe(false);
    expect(DDBItemImporter.configuredActivitySelection(undefined, false)).toBe(false);
  });

  it("lets a saved list give way to retain all only once ticked", () => {
    const item = makeItem({ flags: { retainActivityUseSpent: ["Concoct Elixir"] } });
    const unticked = DDBItemImporter.configuredActivitySelection(["Concoct Elixir"], false);
    expect(DDBItemImporter.retainActivitySelection({ retainActivityUseSpent: unticked } as any, item))
      .toEqual(["Concoct Elixir"]);
    const ticked = DDBItemImporter.configuredActivitySelection(["Concoct Elixir"], true);
    expect(DDBItemImporter.retainActivitySelection({ retainActivityUseSpent: ticked } as any, item)).toBe(true);
  });

  it("adds activity names remembered on the existing item to an enricher's list", () => {
    const item = makeItem({ flags: { retainActivityUseSpent: ["Cursed Hunger"] } });
    expect(DDBItemImporter.retainActivitySelection({ retainActivityUseSpent: ["Cursed Hunger", "Howl"] } as any, item))
      .toEqual(["Cursed Hunger", "Howl"]);
    expect(DDBItemImporter.retainActivitySelection({ retainActivityUseSpent: ["Howl"] } as any, makeItem()))
      .toEqual(["Howl"]);
  });

});

describe("DDBItemImporter.restoreActivityUseSpent", () => {

  it("copies spent onto the matching activity id", () => {
    const existing = makeItem({ activities: { ddbConcoctElixir: makeActivity({ id: "ddbConcoctElixir", name: "Concoct Elixir", spent: 2 }) } });
    const item = makeItem({ activities: { ddbConcoctElixir: makeActivity({ id: "ddbConcoctElixir", name: "Concoct Elixir", spent: 0 }) } });

    DDBItemImporter.restoreActivityUseSpent(existing, item, true);

    expect(item.system.activities.ddbConcoctElixir.uses.spent).toBe(2);
  });

  it("falls back to a name match when the activity id changed", () => {
    const existing = makeItem({ activities: { oldIdIIIIIIIIIII: makeActivity({ id: "oldIdIIIIIIIIIII", name: "Concoct Elixir", spent: 3 }) } });
    const item = makeItem({ activities: { ddbConcoctElixir: makeActivity({ id: "ddbConcoctElixir", name: "Concoct Elixir", spent: 0 }) } });

    DDBItemImporter.restoreActivityUseSpent(existing, item, true);

    expect(item.system.activities.ddbConcoctElixir.uses.spent).toBe(3);
  });

  it("leaves an activity that has no uses max of its own alone", () => {
    const existing = makeItem({ activities: { ddbConcoctElixir: makeActivity({ id: "ddbConcoctElixir", name: "Concoct Elixir", spent: 2 }) } });
    const item = makeItem({ activities: { ddbConcoctElixir: makeActivity({ id: "ddbConcoctElixir", name: "Concoct Elixir", max: "", spent: 0 }) } });

    DDBItemImporter.restoreActivityUseSpent(existing, item, true);

    expect(item.system.activities.ddbConcoctElixir.uses.spent).toBe(0);
  });

  it("keeps the new default when the existing activity had no max of its own", () => {
    const existing = makeItem({ activities: { ddbConcoctElixir: makeActivity({ id: "ddbConcoctElixir", name: "Concoct Elixir", max: "", spent: 0 }) } });
    const item = makeItem({ activities: { ddbConcoctElixir: makeActivity({ id: "ddbConcoctElixir", name: "Concoct Elixir", max: "1", spent: 1 }) } });

    DDBItemImporter.restoreActivityUseSpent(existing, item, true);

    expect(item.system.activities.ddbConcoctElixir.uses.spent).toBe(1);
  });

  it("clamps a retained value to a max that shrank between imports", () => {
    const existing = makeItem({ activities: { ddbConcoctElixir: makeActivity({ id: "ddbConcoctElixir", name: "Concoct Elixir", max: "5", spent: 5 }) } });
    const item = makeItem({ activities: { ddbConcoctElixir: makeActivity({ id: "ddbConcoctElixir", name: "Concoct Elixir", max: "2", spent: 0 }) } });

    DDBItemImporter.restoreActivityUseSpent(existing, item, true);

    expect(item.system.activities.ddbConcoctElixir.uses.spent).toBe(2);
  });

  it("does not clamp against a formula max", () => {
    const existing = makeItem({ activities: { ddbConcoctElixir: makeActivity({ id: "ddbConcoctElixir", name: "Concoct Elixir", max: "@prof", spent: 4 }) } });
    const item = makeItem({ activities: { ddbConcoctElixir: makeActivity({ id: "ddbConcoctElixir", name: "Concoct Elixir", max: "@prof", spent: 0 }) } });

    DDBItemImporter.restoreActivityUseSpent(existing, item, true);

    expect(item.system.activities.ddbConcoctElixir.uses.spent).toBe(4);
  });

  it("only restores the named activities when given a list", () => {
    const existing = makeItem({ activities: {
      ddbConcoctElixir: makeActivity({ id: "ddbConcoctElixir", name: "Concoct Elixir", spent: 2 }),
      ddbDrinkElixirII: makeActivity({ id: "ddbDrinkElixirII", name: "Drink Elixir", spent: 1 }),
    } });
    const item = makeItem({ activities: {
      ddbConcoctElixir: makeActivity({ id: "ddbConcoctElixir", name: "Concoct Elixir", spent: 0 }),
      ddbDrinkElixirII: makeActivity({ id: "ddbDrinkElixirII", name: "Drink Elixir", spent: 0 }),
    } });

    DDBItemImporter.restoreActivityUseSpent(existing, item, ["Concoct Elixir"]);

    expect(item.system.activities.ddbConcoctElixir.uses.spent).toBe(2);
    expect(item.system.activities.ddbDrinkElixirII.uses.spent).toBe(0);
  });

  it("skips an existing activity with no recorded spent value", () => {
    const existing = makeItem({ activities: { ddbConcoctElixir: makeActivity({ id: "ddbConcoctElixir", name: "Concoct Elixir", spent: null }) } });
    const item = makeItem({ activities: { ddbConcoctElixir: makeActivity({ id: "ddbConcoctElixir", name: "Concoct Elixir", spent: 0 }) } });

    DDBItemImporter.restoreActivityUseSpent(existing, item, true);

    expect(item.system.activities.ddbConcoctElixir.uses.spent).toBe(0);
  });

  it("reads a live document, whose activities are a Map not a plain object", () => {
    // an owned Item's system.activities is an ActivityCollection: keyed access and
    // Object.values both come back empty, so the source data has to be taken first
    const activities = new Map([
      ["ddbCursedHunger", makeActivity({ id: "ddbCursedHunger", name: "Cursed Hunger", max: "99", spent: 15 })],
    ]);
    const existing = {
      name: "Hypnovulfen Figure",
      type: "equipment",
      flags: { ddbimporter: { retainActivityUseSpent: ["Cursed Hunger"] } },
      system: { activities },
      toObject: () => ({
        name: "Hypnovulfen Figure",
        type: "equipment",
        flags: { ddbimporter: { retainActivityUseSpent: ["Cursed Hunger"] } },
        system: { activities: Object.fromEntries(activities) },
      }),
    } as any;
    const item = makeItem({ activities: { ddbCursedHunger: makeActivity({ id: "ddbCursedHunger", name: "Cursed Hunger", max: "99", spent: 99 }) } });

    DDBItemImporter.restoreActivityUseSpent(existing, item, ["Cursed Hunger"]);

    expect(item.system.activities.ddbCursedHunger.uses.spent).toBe(15);
  });

  it("does nothing for documents without activities", () => {
    const existing = { name: "Potion", type: "consumable", flags: {}, system: { uses: { max: "1", spent: 1 } } } as any;
    const item = { name: "Potion", type: "consumable", flags: {}, system: { uses: { max: "1", spent: 0 } } } as any;

    expect(() => DDBItemImporter.restoreActivityUseSpent(existing, item, true)).not.toThrow();
    expect(item.system.uses.spent).toBe(0);
  });

  const cast = (id: string, name: string, spent: number, level: number | null = null) =>
    ({ ...makeActivity({ id, name, max: "1", spent }), type: "cast", spell: { level } });
  const fallback = (id: string, spell: string, spent: number, level: number | null = null) =>
    ({ ...makeActivity({ id, name: `Cast ${spell}`, max: "1", spent }), type: "utility", flags: { ddbimporter: { castSpell: { name: spell, level } } } });

  it("carries a missing spell's fallback use over to the cast that replaced it", () => {
    const existing = makeItem({ activities: { utilityCaGaItem: fallback("utilityCaGaItem", "Gate", 1) } });
    const item = makeItem({ activities: { castGateIIIIIIIII: cast("castGateIIIIIIIII", "Gate", 0) } });

    DDBItemImporter.restoreActivityUseSpent(existing, item, true);

    expect(item.system.activities.castGateIIIIIIIII.uses.spent).toBe(1);
  });

  it("reads a fallback saved before it named its spell from its name, as a utility only", () => {
    const legacy = { ...makeActivity({ id: "utilityOld", name: "Cast Gate", max: "1", spent: 1 }), type: "utility" };
    const item = makeItem({ activities: { castGate: cast("castGate", "Gate (Cubic Gate)", 0) } });
    DDBItemImporter.restoreActivityUseSpent(makeItem({ activities: { utilityOld: legacy } }), item, true);
    expect(item.system.activities.castGate.uses.spent).toBe(1);

    const attack = { ...legacy, type: "attack" };
    const other = makeItem({ activities: { castGate: cast("castGate", "Gate (Cubic Gate)", 0) } });
    DDBItemImporter.restoreActivityUseSpent(makeItem({ activities: { utilityOld: attack } }), other, true);
    expect(other.system.activities.castGate.uses.spent).toBe(0);
  });

  it("matches a cast DDB began shipping to the enricher's cast of the same spell", () => {
    const existing = makeItem({ activities: { castBeacon: cast("castBeacon", "Beacon of Hope", 1) } });
    const shipped = "Beacon of Hope (Armor of Safeguarding, Plate) (Legacy)";
    const item = makeItem({ activities: { castBeOfHoArOf: cast("castBeOfHoArOf", shipped, 0) } });

    DDBItemImporter.restoreActivityUseSpent(existing, item, true);

    expect(item.system.activities.castBeOfHoArOf.uses.spent).toBe(1);
  });

  it("tells casts of one spell apart by level, and pairs nothing it cannot tell apart", () => {
    const existing = makeItem({ activities: {
      castFireball3: cast("castFireball3", "Fireball", 1, 3),
      castFireball5: cast("castFireball5", "Fireball", 1, 5),
    } });
    const item = makeItem({ activities: {
      castFiNew3: cast("castFiNew3", "Fireball (Wand)", 0, 3),
      utilityFiNew: fallback("utilityFiNew", "Fireball", 0),
    } });

    DDBItemImporter.restoreActivityUseSpent(existing, item, true);

    expect(item.system.activities.castFiNew3.uses.spent).toBe(1);
    // the level-less fallback could be either remaining cast's continuation: one is left, so it pairs
    expect(item.system.activities.utilityFiNew.uses.spent).toBe(1);
  });

  it("gives one previous activity's spent use to one replacement only", () => {
    const existing = makeItem({ activities: { utilityFi: fallback("utilityFi", "Fireball", 1) } });
    const item = makeItem({ activities: {
      castFi3: cast("castFi3", "Fireball (Wand)", 0, 3),
      castFi5: cast("castFi5", "Fireball (Wand)", 0, 5),
    } });

    DDBItemImporter.restoreActivityUseSpent(existing, item, { activityIds: ["utilityFi"] });

    expect(item.system.activities.castFi3.uses.spent).toBe(0);
    expect(item.system.activities.castFi5.uses.spent).toBe(0);
  });

  it("leaves a name shared by several activities to the spell pairing, which reads their levels", () => {
    const existing = makeItem({ activities: {
      old3: cast("old3", "Fireball (Wand)", 1, 3),
      old5: cast("old5", "Fireball (Wand)", 0, 5),
    } });
    const item = makeItem({ activities: {
      new5: cast("new5", "Fireball (Wand)", 0, 5),
      new3: cast("new3", "Fireball (Wand)", 0, 3),
    } });

    DDBItemImporter.restoreActivityUseSpent(existing, item, true);

    expect(item.system.activities.new3.uses.spent).toBe(1);
    expect(item.system.activities.new5.uses.spent).toBe(0);
  });

  it("never pairs casts of one spell at two known levels, by id or by a remaining unique name", () => {
    const existing = makeItem({ activities: {
      castFi: cast("castFi", "Fireball (Wand)", 1, 3),
      old5: cast("old5", "Fireball", 1, 5),
    } });
    const item = makeItem({ activities: {
      castFi: cast("castFi", "Fireball (Wand)", 0, 5),
      new7: cast("new7", "Fireball", 0, 7),
    } });

    DDBItemImporter.restoreActivityUseSpent(existing, item, true);

    // the reused id now casts at 5th level, which continues the old 5th-level cast, not the 3rd
    expect(item.system.activities.castFi.uses.spent).toBe(1);
    expect(item.system.activities.new7.uses.spent).toBe(0);
  });

  it("applies a name remembered for a fallback to the cast that replaced it", () => {
    const existing = makeItem({ activities: { utilityOld: fallback("utilityOld", "Gate", 1) } });
    const item = makeItem({ activities: {
      castGate: cast("castGate", "Gate (Cubic Gate)", 0),
      other: makeActivity({ id: "other", name: "Other", max: "1", spent: 0 }),
    } });

    DDBItemImporter.restoreActivityUseSpent(existing, item, ["Cast Gate"]);

    expect(item.system.activities.castGate.uses.spent).toBe(1);
    expect(DDBItemImporter.forwardActivityNames(
      ["Cast Gate"], Object.values(item.system.activities), Object.values(existing.system.activities),
    )).toEqual(["Cast Gate", "Gate (Cubic Gate)"]);
  });

  it("never pairs an activity that is not a cast by its spell", () => {
    const existing = makeItem({ activities: { castGate: cast("castGate", "Gate (Cubic Gate)", 1) } });
    const item = makeItem({ activities: { utilityGate: { ...makeActivity({ id: "utilityGate", name: "Gate", max: "1" }), type: "utility" } } });

    DDBItemImporter.restoreActivityUseSpent(existing, item, true);

    expect(item.system.activities.utilityGate.uses.spent).toBe(0);
  });
});

describe("DDBItemImporter.updateCharacterItemFlags", () => {
  const inventoryItem = (uses: Record<string, unknown>, activities: Record<string, any> = {}) =>
    ({ name: "Chromatic Rose", type: "equipment", flags: { ddbimporter: {} }, system: { uses, activities } }) as any;

  it("gives a compendium copy of an inventory item the parsed spent count, clamped to the copy's maximum", () => {
    const replaced = DDBItemImporter.updateCharacterItemFlags(
      inventoryItem({ max: "5", spent: 4 }), inventoryItem({ max: "3", spent: 0 }),
    ) as any;
    expect(replaced.system.uses.spent).toBe(3);
  });

  it("leaves a copy without a pool alone, and keeps a count against a formula maximum", () => {
    const noPool = DDBItemImporter.updateCharacterItemFlags(inventoryItem({ max: "3", spent: 2 }), inventoryItem({ max: "", spent: 0 })) as any;
    expect(noPool.system.uses.spent).toBe(0);
    const formula = DDBItemImporter.updateCharacterItemFlags(
      inventoryItem({ max: "3", spent: 2 }), inventoryItem({ max: "@prof", spent: 0 }),
    ) as any;
    expect(formula.system.uses.spent).toBe(2);
  });

  it("gives the copy a zero DDB count, and leaves a copy alone when the parse has no pool", () => {
    const zero = DDBItemImporter.updateCharacterItemFlags(inventoryItem({ max: "3", spent: 0 }), inventoryItem({ max: "3", spent: 2 })) as any;
    expect(zero.system.uses.spent).toBe(0);
    const poolless = DDBItemImporter.updateCharacterItemFlags(inventoryItem({ max: "", spent: 0 }), inventoryItem({ max: "3", spent: 2 })) as any;
    expect(poolless.system.uses.spent).toBe(2);
  });

  it("leaves the copy's activity counts alone without a retain flag", () => {
    const parsed = inventoryItem({ max: "", spent: 0 }, { castAAAAAAAAAAAAA: makeActivity({ id: "castAAAAAAAAAAAAA", name: "Fly", max: "1", spent: 0 }) });
    const copy = inventoryItem({ max: "", spent: 0 }, { castAAAAAAAAAAAAA: makeActivity({ id: "castAAAAAAAAAAAAA", name: "Fly", max: "1", spent: 1 }) });
    const replaced = DDBItemImporter.updateCharacterItemFlags(parsed, copy) as any;
    expect(replaced.system.activities.castAAAAAAAAAAAAA.uses.spent).toBe(1);
  });
});
