import { limitCachedSpellProfiles } from "../../src/hooks/init/castProfiles";

const CAST_FOR = ".Item.broochIdIIIIIIII.Activity.castAlterSelfII";

/** A cached spell being created on an actor whose brooch cast carries `castProfiles`. */
function cachedSpell(castProfiles: string[] | undefined, source: Record<string, any>, cachedFor = CAST_FOR) {
  const cast = { flags: { ddbimporter: castProfiles ? { castProfiles } : {} } };
  const activities = new Map([["castAlterSelfII", cast]]);
  const items = new Map([["broochIdIIIIIIII", { system: { activities } }]]);
  const updates: Record<string, unknown>[] = [];
  return {
    spell: {
      parent: { items },
      _source: { ...source, flags: { dnd5e: { cachedFor, ...source.flags?.dnd5e } } } as Record<string, any>,
      updateSource: (changes: Record<string, unknown>) => updates.push(changes),
    },
    updates,
  };
}

/** The importer's Alter Self: one enchant profile per option, with rider effects and a rider enchant. */
function importerAlterSelf() {
  return {
    flags: { dnd5e: { riders: { activity: ["ddbAlterSelfNatW"], effect: ["altAquaticrdr", "altAppearancerdr"] } } },
    effects: [
      { _id: "altAquaticrdr", name: "Alter Self: Aquatic Adaptation" },
      { _id: "altAppearancerdr", name: "Alter Self: Change Appearance" },
      { _id: "altAquaticenc", name: "Aquatic Adaptation" },
      { _id: "altAppearanceenc", name: "Change Appearance" },
      { _id: "altWeaponsenc", name: "Natural Weapons" },
      { _id: "altWeaponsstr", name: "Alter Self: Natural Weapon" },
    ],
    system: { activities: {
      ddbAlterSelfEnch: { type: "enchant", effects: [
        { _id: "altAquaticenc", riders: { activity: [], effect: ["altAquaticrdr"] } },
        { _id: "altAppearanceenc", riders: { activity: [], effect: ["altAppearancerdr"] } },
        { _id: "altWeaponsenc", riders: { activity: ["ddbAlterSelfNatW"], effect: [] } },
      ] },
      ddbAlterSelfNatW: { type: "enchant", effects: [{ _id: "altWeaponsstr", riders: { activity: [], effect: [] } }] },
    } },
  };
}

/** The official layout: a utility activity per option, the natural weapons as separate attacks. */
function officialAlterSelf() {
  return {
    effects: [
      { _id: "aquaticEffect", name: "Aquatic Adaptation" },
      { _id: "appearanceEffect", name: "Altered Appearance" },
      { _id: "weaponEffect", name: "Natural Weapon" },
    ],
    system: { activities: {
      aquatic: { type: "utility", name: "Aquatic Adaptation", effects: [{ _id: "aquaticEffect" }] },
      appearance: { type: "utility", name: "Change Appearance", effects: [{ _id: "appearanceEffect" }] },
      weapons: { type: "utility", name: "Natural Weapons", effects: [{ _id: "weaponEffect" }] },
      claws: { type: "attack", name: "Attack: Claws", effects: [] },
    } },
  };
}

describe("limitCachedSpellProfiles", () => {
  it("keeps only the named profile, dropping the other profiles' rider activities and effects", () => {
    const { spell, updates } = cachedSpell(["Change Appearance"], importerAlterSelf());
    limitCachedSpellProfiles(spell);
    expect(updates).toHaveLength(1);
    const [changes] = updates as Record<string, any>[];
    expect(changes["system.activities.ddbAlterSelfEnch.effects"]).toEqual([
      { _id: "altAppearanceenc", riders: { activity: [], effect: ["altAppearancerdr"] } },
    ]);
    expect(changes["system.activities.ddbAlterSelfNatW"]).toBe(_del);
    expect(spell._source.effects.map((effect: any) => effect._id)).toEqual(["altAppearancerdr", "altAppearanceenc"]);
    expect(changes["flags.dnd5e.riders"]).toEqual({ activity: [], effect: ["altAppearancerdr"] });
  });

  it("follows rider activities and effects held on the enchantment effect itself", () => {
    const source: Record<string, any> = importerAlterSelf();
    // the Natural Weapons rider moves from the profile to its enchantment effect, as dnd5e also reads it there
    source.system.activities.ddbAlterSelfEnch.effects[2].riders = { activity: [], effect: [] };
    source.effects.find((effect: any) => effect._id === "altWeaponsenc").system = { rider: { activities: ["ddbAlterSelfNatW"], effects: [] } };
    source.effects.find((effect: any) => effect._id === "altAppearanceenc").system = { rider: { activities: [], effects: [".ActiveEffect.altAppearancerdr"] } };
    source.system.activities.ddbAlterSelfEnch.effects[1].riders = { activity: [], effect: [] };
    const { spell, updates } = cachedSpell(["Change Appearance"], source);
    limitCachedSpellProfiles(spell);
    const [changes] = updates as Record<string, any>[];
    expect(changes["system.activities.ddbAlterSelfNatW"]).toBe(_del);
    expect(spell._source.effects.map((effect: any) => effect._id)).toEqual(["altAppearancerdr", "altAppearanceenc"]);
  });

  it("keeps only the named activity of a spell with one activity per option", () => {
    const { spell, updates } = cachedSpell(["Change Appearance"], officialAlterSelf());
    limitCachedSpellProfiles(spell);
    const [changes] = updates as Record<string, any>[];
    expect(Object.keys(changes).filter((key) => key.startsWith("system.activities.")).sort()).toEqual([
      "system.activities.aquatic", "system.activities.claws", "system.activities.weapons",
    ]);
    expect(spell._source.effects.map((effect: any) => effect._id)).toEqual(["appearanceEffect"]);
  });

  it("keeps only the named effect of one activity applying an effect per option", () => {
    const source = {
      effects: [
        { _id: "aquaticEffect", name: "Aquatic Adaptation" },
        { _id: "appearanceEffect", name: "Changed Appearance" },
        { _id: "weaponEffect", name: "Natural Weapons" },
      ],
      system: { activities: { cast: { type: "utility", name: "Cast", effects: [{ _id: "aquaticEffect" }, { _id: "appearanceEffect" }, { _id: "weaponEffect" }] } } },
    };
    const { spell, updates } = cachedSpell(["Change Appearance", "Changed Appearance"], source);
    limitCachedSpellProfiles(spell);
    expect(updates).toEqual([{ "system.activities.cast.effects": [{ _id: "appearanceEffect" }] }]);
    expect(spell._source.effects.map((effect: any) => effect._id)).toEqual(["appearanceEffect"]);
  });

  it("keeps an activity applying a named effect when another activity is named for the option", () => {
    const source = {
      effects: [
        { _id: "aquaticEffect", name: "Aquatic Adaptation" },
        { _id: "appearanceEffect", name: "Changed Appearance" },
      ],
      system: { activities: {
        cast: { type: "utility", name: "Cast", effects: [{ _id: "aquaticEffect" }, { _id: "appearanceEffect" }] },
        extra: { type: "utility", name: "Change Appearance", effects: [] },
        other: { type: "utility", name: "Something Else", effects: [] },
      } },
    };
    const { spell, updates } = cachedSpell(["Change Appearance", "Changed Appearance"], source);
    limitCachedSpellProfiles(spell);
    const [changes] = updates as Record<string, any>[];
    expect(changes["system.activities.cast.effects"]).toEqual([{ _id: "appearanceEffect" }]);
    expect(changes["system.activities.other"]).toBe(_del);
    expect(changes["system.activities.extra"]).toBeUndefined();
    expect(spell._source.effects.map((effect: any) => effect._id)).toEqual(["appearanceEffect"]);
  });

  it("leaves a spell alone when its cast names no profiles, or none that match", () => {
    for (const profiles of [undefined, ["Shapechange"]]) {
      for (const source of [importerAlterSelf(), officialAlterSelf()]) {
        const { spell, updates } = cachedSpell(profiles, source);
        limitCachedSpellProfiles(spell);
        expect(updates).toEqual([]);
        expect(spell._source.effects).toHaveLength(source.effects.length);
      }
    }
  });

  it("leaves an item that is no cast's cached spell alone", () => {
    const { spell, updates } = cachedSpell(["Change Appearance"], importerAlterSelf(), "");
    limitCachedSpellProfiles(spell);
    expect(updates).toEqual([]);
  });
});
