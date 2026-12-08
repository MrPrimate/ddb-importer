import { applyCastCheckDC } from "../../src/hooks/init/castCheckDC";

const CAST_FOR = ".Item.tattooIdIIIIIIII.Activity.castDisguiseIII";

/** A cached spell being created for an item's cast with a fixed DC. */
function cachedSpell(
  { challenge = { override: true, save: "13" }, importer = true, cachedFor = CAST_FOR }:
  { challenge?: Record<string, any>; importer?: boolean; cachedFor?: string } = {},
) {
  const activities = new Map([["castDisguiseIII", { spell: { challenge } }]]);
  const item = { flags: importer ? { ddbimporter: {} } : {}, system: { activities } };
  const updates: Record<string, unknown>[] = [];
  return {
    spell: {
      parent: { items: new Map([["tattooIdIIIIIIII", item]]) },
      _source: {
        flags: { dnd5e: { cachedFor } },
        system: { activities: {
          study: { type: "check", check: { dc: { calculation: "spellcasting", formula: "" } } },
          fixed: { type: "check", check: { dc: { calculation: "", formula: "15" } } },
          change: { type: "utility" },
        } },
      },
      updateSource: (changes: Record<string, unknown>) => updates.push(changes),
    },
    updates,
  };
}

describe("applyCastCheckDC", () => {
  it("gives a spellcasting-DC check the cast's fixed DC", () => {
    const { spell, updates } = cachedSpell();
    applyCastCheckDC(spell);
    expect(updates).toEqual([{
      "system.activities.study.check.dc.calculation": "",
      "system.activities.study.check.dc.formula": "13",
    }]);
  });

  it("leaves a cast without a fixed DC, another module's item and other items alone", () => {
    for (const options of [
      { challenge: { override: false, save: "13" } },
      { challenge: { override: true, save: null } },
      { importer: false },
      { cachedFor: "" },
    ]) {
      const { spell, updates } = cachedSpell(options);
      applyCastCheckDC(spell);
      expect(updates).toEqual([]);
    }
  });
});
