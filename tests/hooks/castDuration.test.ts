import { applyCastDuration, castDurationUpdates } from "../../src/hooks/init/castDuration";

const CAST_FOR = ".Item.charmIdIIIIIIIII.Activity.castDisguise6Hour";

/** A cached one-hour spell being created for an item's cast with a duration override. */
function cachedSpell(
  { duration = { override: true, value: "6", units: "hour" }, importer = true, effects, spellDuration }:
  { duration?: Record<string, any>; importer?: boolean; effects?: Record<string, any>[]; spellDuration?: Record<string, any> } = {},
) {
  const activities = new Map([["castDisguise6Hour", { duration }]]);
  const item = { flags: importer ? { ddbimporter: {} } : {}, system: { activities } };
  const updates: Record<string, any>[] = [];
  return {
    spell: {
      parent: { items: new Map([["charmIdIIIIIIIII", item]]) },
      _source: {
        flags: { dnd5e: { cachedFor: CAST_FOR } },
        system: { duration: spellDuration ?? { value: "1", units: "hour" } },
        effects: effects ?? [
          { _id: "disguised", duration: { value: 3600, units: "seconds", expiry: "turnStart" } },
          { _id: "rider", duration: { value: 1, units: "rounds" } },
          { _id: "open", duration: { value: null, units: "seconds" } },
        ],
      },
      updateSource: (changes: Record<string, any>) => updates.push(changes),
    },
    updates,
  };
}

describe("applyCastDuration", () => {
  it("gives the cast's duration to effects that last as long as the spell", () => {
    const { spell, updates } = cachedSpell();
    applyCastDuration(spell);
    expect(updates).toHaveLength(1);
    expect(updates[0].effects.map((effect: any) => [effect._id, effect.duration])).toEqual([
      ["disguised", { value: 6, units: "hours", expiry: "turnStart" }],
      ["rider", { value: 1, units: "rounds" }],
      ["open", { value: null, units: "seconds" }],
    ]);
    // the effect's own duration, to put back, and the one given
    expect(updates[0].effects[0].flags.ddbimporter.castDuration).toEqual({
      value: 3600, units: "seconds", applied: { value: 6, units: "hours" },
    });
  });

  it("follows a later change to the cast, and puts the effect's own duration back without an override", () => {
    const changed = [{
      _id: "disguised",
      duration: { value: 6, units: "hours", expiry: "turnStart" },
      flags: { ddbimporter: { castDuration: { value: 3600, units: "seconds", applied: { value: 6, units: "hours" } } } },
    }];
    const longer = cachedSpell({ duration: { override: true, value: "8", units: "hour" }, effects: changed }).spell;
    expect(castDurationUpdates(longer)).toEqual([{
      _id: "disguised",
      duration: { value: 8, units: "hours", expiry: "turnStart" },
      "flags.ddbimporter.castDuration": { value: 3600, units: "seconds", applied: { value: 8, units: "hours" } },
    }]);
    // unchanged when the cast still gives the same duration
    expect(castDurationUpdates(cachedSpell({ effects: changed }).spell)).toEqual([]);
    for (const duration of [{ override: false, value: "6", units: "hour" }, { override: true, value: "1", units: "hour" }]) {
      expect(castDurationUpdates(cachedSpell({ duration, effects: changed }).spell)).toEqual([{
        _id: "disguised",
        duration: { value: 3600, units: "seconds", expiry: "turnStart" },
        "flags.ddbimporter.castDuration": null,
      }]);
    }
  });

  it("marks an effect edited on the copy since, and leaves it from then on", () => {
    const castDuration = { value: 3600, units: "seconds", applied: { value: 6, units: "hours" } };
    // the second edit puts the effect's own hour back, the third writes the given length another way
    for (const edit of [{ value: 2, units: "hours" }, { value: 1, units: "hours" }, { value: 360, units: "minutes" }]) {
      const edited = [{ _id: "disguised", duration: edit, flags: { ddbimporter: { castDuration } } }];
      for (const duration of [{ override: true, value: "8", units: "hour" }, { override: false, value: "6", units: "hour" }]) {
        expect(castDurationUpdates(cachedSpell({ duration, effects: edited }).spell)).toEqual([{
          _id: "disguised",
          "flags.ddbimporter.castDuration": { edited: true },
        }]);
      }
      const marked = [{ _id: "disguised", duration: edit, flags: { ddbimporter: { castDuration: { ...castDuration, edited: true } } } }];
      expect(castDurationUpdates(cachedSpell({ effects: marked }).spell)).toEqual([]);
    }
  });

  it("counts turns and rounds apart, and months by their count", () => {
    const effects = [
      { _id: "round", duration: { value: 1, units: "rounds" } },
      { _id: "turn", duration: { value: 1, units: "turns" } },
    ];
    const rounds = cachedSpell({ duration: { override: true, value: "2", units: "round" }, spellDuration: { value: "1", units: "round" }, effects });
    applyCastDuration(rounds.spell);
    expect(rounds.updates[0].effects.map((effect: any) => [effect._id, effect.duration])).toEqual([
      ["round", { value: 2, units: "rounds" }],
      ["turn", { value: 1, units: "turns" }],
    ]);
    const months = cachedSpell({
      duration: { override: true, value: "2", units: "month" },
      spellDuration: { value: "1", units: "month" },
      effects: [{ _id: "month", duration: { value: 1, units: "months" } }],
    });
    applyCastDuration(months.spell);
    expect(months.updates[0].effects[0].duration).toEqual({ value: 2, units: "months" });
  });

  it("matches an effect stored in the spell's own unit", () => {
    const { spell, updates } = cachedSpell({ effects: [{ _id: "disguised", duration: { value: 1, units: "hours" } }] });
    applyCastDuration(spell);
    expect(updates[0].effects[0].duration).toEqual({ value: 6, units: "hours" });
  });

  it("leaves a cast without an override, a formula, another module's item and a spell with no matching effect alone", () => {
    for (const options of [
      { duration: { override: false, value: "6", units: "hour" } },
      { duration: { override: true, value: "@prof", units: "hour" } },
      { duration: { override: true, value: "", units: "spec" } },
      { importer: false },
      { effects: [{ _id: "rider", duration: { value: 1, units: "rounds" } }] },
    ]) {
      const { spell, updates } = cachedSpell(options);
      applyCastDuration(spell);
      expect(updates).toEqual([]);
    }
  });
});
