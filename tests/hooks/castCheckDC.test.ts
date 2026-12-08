import { applyCastCheckDC, castCheckDCChanges } from "../../src/hooks/init/castCheckDC";

const CAST_FOR = ".Item.tattooIdIIIIIIII.Activity.castDisguiseIII";

/** A cached spell being created for an item's cast with a fixed DC. */
function cachedSpell(
  { challenge = { override: true, save: "13" }, importer = true, cachedFor = CAST_FOR, study, marks }:
  {
    challenge?: Record<string, any>; importer?: boolean; cachedFor?: string;
    study?: Record<string, any>; marks?: Record<string, any>[];
  } = {},
) {
  const activities = new Map([["castDisguiseIII", { spell: { challenge } }]]);
  const item = { flags: importer ? { ddbimporter: {} } : {}, system: { activities } };
  const updates: Record<string, unknown>[] = [];
  return {
    spell: {
      parent: { items: new Map([["tattooIdIIIIIIII", item]]) },
      _source: {
        flags: { dnd5e: { cachedFor }, ...(marks ? { ddbimporter: { castCheckDC: marks } } : {}) },
        system: { activities: {
          study: { type: "check", check: { dc: study ?? { calculation: "spellcasting", formula: "" } } },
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
      "flags.ddbimporter.castCheckDC": [{ id: "study", formula: "", applied: "13" }],
    }]);
  });

  it("follows a later change to the cast's DC, and puts the actor's DC back when it is cleared", () => {
    const given = { study: { calculation: "", formula: "13" }, marks: [{ id: "study", formula: "", applied: "13" }] };
    expect(castCheckDCChanges(cachedSpell({ ...given, challenge: { override: true, save: "15" } }).spell)).toEqual({
      "system.activities.study.check.dc.calculation": "",
      "system.activities.study.check.dc.formula": "15",
      "flags.ddbimporter.castCheckDC": [{ id: "study", formula: "", applied: "15" }],
    });
    expect(castCheckDCChanges(cachedSpell(given).spell)).toBeNull();
    for (const challenge of [{ override: false, save: "13" }, { override: true, save: "" }]) {
      expect(castCheckDCChanges(cachedSpell({ ...given, challenge }).spell)).toEqual({
        "system.activities.study.check.dc.calculation": "spellcasting",
        "system.activities.study.check.dc.formula": "",
        "flags.ddbimporter.castCheckDC": [],
      });
    }
  });

  it("marks a check whose DC was edited on the copy since, and leaves it from then on", () => {
    const marks = [{ id: "study", formula: "", applied: "13" }];
    for (const study of [{ calculation: "", formula: "18" }, { calculation: "spellcasting", formula: "" }]) {
      for (const challenge of [{ override: true, save: "15" }, { override: false, save: "13" }]) {
        expect(castCheckDCChanges(cachedSpell({ study, marks, challenge }).spell))
          .toEqual({ "flags.ddbimporter.castCheckDC": [{ id: "study", edited: true }] });
      }
      // the edit back to the spellcasting DC is not taken as a check to give the cast's DC
      expect(castCheckDCChanges(cachedSpell({ study, marks: [{ id: "study", edited: true }] }).spell)).toBeNull();
    }
  });

  it("follows the cast on a mark from before the given DC was recorded", () => {
    const study = { calculation: "", formula: "13" };
    expect(castCheckDCChanges(cachedSpell({ study, marks: [{ id: "study", formula: "" }], challenge: { override: true, save: "15" } }).spell)).toEqual({
      "system.activities.study.check.dc.calculation": "",
      "system.activities.study.check.dc.formula": "15",
      "flags.ddbimporter.castCheckDC": [{ id: "study", formula: "", applied: "15" }],
    });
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
