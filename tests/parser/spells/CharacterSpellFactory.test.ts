// Mock the deep dependency chain pulled in by CharacterSpellFactory; the helpers under test need
// none of it.
// parseSpell hands back a bare spell item so the generate* passes can run without the spell parser
vi.mock("../../../src/parser/spells/DDBSpell", () => ({
  default: class {
    static async parseSpell(data: any) {
      return { name: data.definition.name, type: "spell", system: { ability: "", level: data.definition.level, source: { rules: "2024" } }, flags: {} };
    }
  },
}));
vi.mock("../../../src/parser/enrichers/mixins/DDBEnricherFactoryMixin", () => ({ default: class {} }));

import CharacterSpellFactory, { hasHealingReroll } from "../../../src/parser/spells/CharacterSpellFactory";
import logger from "../../../src/lib/Logger";

function makeFeatDDB(feats: any[]): any {
  return { character: { feats } };
}

// sourceId 2 is the 2014 PHB, 145 the 2024 PHB
function healerFeat(sourceId: number): any {
  return { definition: { id: 22, name: "Healer", sources: [{ sourceId, pageNumber: 167, sourceType: 1 }] } };
}

describe("CharacterSpellFactory.hasHealingReroll", () => {
  it("is true for the 2024 Healer feat", () => {
    expect(hasHealingReroll(makeFeatDDB([healerFeat(145)]))).toBe(true);
  });

  it("is false for the 2014 Healer feat, which has no reroll", () => {
    expect(hasHealingReroll(makeFeatDDB([healerFeat(2)]))).toBe(false);
  });

  it("is false when the character has no Healer feat", () => {
    expect(hasHealingReroll(makeFeatDDB([
      { definition: { id: 1, name: "Alert", sources: [{ sourceId: 145, pageNumber: 200, sourceType: 1 }] } },
    ]))).toBe(false);
  });

  it("is false when the character has no feats at all", () => {
    expect(hasHealingReroll({ character: {} } as any)).toBe(false);
  });
});

describe("CharacterSpellFactory._applyHealingRerolls", () => {
  function healingSpell(flags: any = {}): any {
    return {
      name: "Cure Wounds",
      flags: { ddbimporter: { ...flags } },
      system: {
        activities: {
          abc: {
            type: "heal",
            healing: { number: 2, denomination: 8, bonus: "@mod", types: ["healing"] },
          },
        },
      },
    };
  }

  // the factory is heavy to construct, and only these fields matter here
  function factory(healingReroll: boolean, spells: any[], granted: any[] = []): any {
    const instance = Object.create(CharacterSpellFactory.prototype);
    instance.healingReroll = healingReroll;
    instance.processed = spells;
    instance._granted = { class: [], feat: granted, race: [], background: [], item: [] };
    return instance;
  }

  it("bakes the reroll onto healing dice and flags the spell", () => {
    const spell = healingSpell();
    factory(true, [spell])._applyHealingRerolls();
    expect(spell.system.activities.abc.healing.modifiers).toEqual(["r1"]);
    expect(spell.flags.ddbimporter.healingReroll).toBe(true);
  });

  it("leaves spells untouched when the character has no reroll", () => {
    const spell = healingSpell();
    factory(false, [spell])._applyHealingRerolls();
    expect(spell.system.activities.abc.healing.modifiers).toBeUndefined();
    expect(spell.flags.ddbimporter.healingReroll).toBeUndefined();
  });

  it("bakes spells granted by a feature or feat, which are not in the spellbook", () => {
    const granted = healingSpell();
    factory(true, [], [granted])._applyHealingRerolls();
    expect(granted.system.activities.abc.healing.modifiers).toEqual(["r1"]);
    expect(granted.flags.ddbimporter.healingReroll).toBe(true);
  });
});

describe("CharacterSpellFactory._applyElementalAdept", () => {
  function damageSpell(name: string, types: string[]): any {
    return {
      name,
      flags: { ddbimporter: {} },
      system: {
        activities: {
          abc: { type: "save", damage: { parts: [{ number: 8, denomination: 6, types }] } },
        },
      },
    };
  }

  function factory(types: string[], spells: any[], granted: Record<string, any[]> = {}): any {
    const instance = Object.create(CharacterSpellFactory.prototype);
    instance.elementalAdeptTypes = types;
    instance.processed = spells;
    instance._granted = { class: [], feat: [], race: [], background: [], item: [], ...granted };
    return instance;
  }

  it("stamps spells from the spellbook and those granted by class features and feats once each", () => {
    const burningHands = damageSpell("Burning Hands", ["fire"]);
    const fireball = damageSpell("Fireball", ["fire"]);
    const produceFlame = damageSpell("Produce Flame", ["fire"]);
    // a spell can sit in both holders; it must not be stamped twice
    factory(["fire"], [burningHands], { class: [fireball, burningHands], feat: [produceFlame] })._applyElementalAdept();
    for (const spell of [burningHands, fireball, produceFlame]) {
      expect(spell.system.activities.abc.damage.parts[0].modifiers).toEqual(["min2"]);
      expect(spell.flags.ddbimporter.elementalAdept).toEqual(["fire"]);
    }
  });

  it("leaves other damage types alone", () => {
    const coneOfCold = damageSpell("Cone of Cold", ["cold"]);
    factory(["fire"], [], { class: [coneOfCold] })._applyElementalAdept();
    expect(coneOfCold.system.activities.abc.damage.parts[0].modifiers).toBeUndefined();
    expect(coneOfCold.flags.ddbimporter.elementalAdept).toBeUndefined();
  });
});

describe("CharacterSpellFactory.featureSourceItem", () => {
  // must reproduce the identifier DDBFeatureMixin stamps on the granting document
  // (`DDBDataUtils.featureIdentifier(originalName)`), or dnd5e's identifiedItems lookup misses
  it("keys a species trait or feat as a feat item", () => {
    expect(CharacterSpellFactory.featureSourceItem("feat", "Drow Magic")).toBe("feat:drow-magic");
    expect(CharacterSpellFactory.featureSourceItem("feat", "Svirfneblin Magic")).toBe("feat:svirfneblin-magic");
  });

  it("keys a background as a background item and slugs like the feature identifier", () => {
    expect(CharacterSpellFactory.featureSourceItem("background", "Sage")).toBe("background:sage");
    expect(CharacterSpellFactory.featureSourceItem("feat", "Fey Ancestry's Gift (Eladrin)")).toBe("feat:fey-ancestrys-gift-eladrin");
  });

  it("keys a dragonmark feat by its official identifier", () => {
    expect(CharacterSpellFactory.featureSourceItem("feat", "Mark of Storm")).toBe("feat:mark-storm");
  });
});

describe("CharacterSpellFactory.isIgnoredFeatureSpell", () => {
  // Wondrous Alteration ships Alter Self twice: the free once-per-rest cast and the always-prepared slot copy
  const freeCast: any = { usesSpellSlot: false, limitedUse: { maxUses: 1, resetType: 2 }, definition: { name: "Alter Self" } };
  const slotCopy: any = { usesSpellSlot: true, limitedUse: null, definition: { name: "Alter Self" } };
  // 2014 invocations such as Bewitching Whispers cast with a slot but once per Long Rest
  const slotLimited: any = { usesSpellSlot: true, limitedUse: { maxUses: 1, resetType: 2 }, definition: { name: "Compulsion" } };
  // at-will invocation grants such as Mask of Many Faces
  const atWill: any = { usesSpellSlot: false, limitedUse: null, definition: { name: "Disguise Self" } };

  it("drops the slot-less and limited-use copies of a listed feature's spell", () => {
    expect(CharacterSpellFactory.isIgnoredFeatureSpell("Wondrous Alteration", freeCast)).toBe(true);
    expect(CharacterSpellFactory.isIgnoredFeatureSpell("Bewitching Whispers", slotLimited)).toBe(true);
    expect(CharacterSpellFactory.isIgnoredFeatureSpell("Mask of Many Faces", atWill)).toBe(true);
  });

  it("keeps the always-prepared slot copy of a listed feature's spell in the spellbook", () => {
    expect(CharacterSpellFactory.isIgnoredFeatureSpell("Wondrous Alteration", slotCopy)).toBe(false);
  });

  it("matches DDB's curly apostrophes against the straight-quoted list entry", () => {
    expect(CharacterSpellFactory.isIgnoredFeatureSpell("Paladin\u2019s Smite", freeCast)).toBe(true);
  });

  it("drops only the leveled slot-less spells of a FEATURE_LEVELED_SPELLS_IGNORE feature", () => {
    const fogCloud: any = { usesSpellSlot: false, limitedUse: null, definition: { name: "Fog Cloud", level: 1 } };
    const cantrip: any = { usesSpellSlot: false, limitedUse: null, definition: { name: "Manipulate Earth", level: 0 } };
    expect(CharacterSpellFactory.isIgnoredFeatureSpell("Nature\u2019s Gift", fogCloud)).toBe(true);
    expect(CharacterSpellFactory.isIgnoredFeatureSpell("Nature's Gift", cantrip)).toBe(false);
  });

  it("ignores nothing for features outside the list", () => {
    expect(CharacterSpellFactory.isIgnoredFeatureSpell("Spirit Seeker", freeCast)).toBe(false);
    expect(CharacterSpellFactory.isIgnoredFeatureSpell(undefined, freeCast)).toBe(false);
  });
});

describe("CharacterSpellFactory mastered spells (Spell Mastery / Signature Spells)", () => {
  const ddb: any = {
    character: {
      classes: [{ classFeatures: [
        { definition: { id: 413, name: "Spell Mastery" } },
        { definition: { id: 414, name: "Signature Spells" } },
        { definition: { id: 1, name: "Arcane Recovery" } },
      ] }],
      choices: { class: [
        { componentId: 413, optionValue: 2001 },
        { componentId: 413, optionValue: null },
        { componentId: 414, optionValue: 3001 },
        { componentId: 1, optionValue: 9999 },
      ] },
    },
  };

  it("collects the picked spell definition ids from the two features' choices only", () => {
    expect([...CharacterSpellFactory.masteredSpellChoiceIds(ddb)].sort()).toEqual([2001, 3001]);
    expect(CharacterSpellFactory.masteredSpellChoiceIds({ character: { classes: [], choices: { class: [] } } } as any).size).toBe(0);
  });

  it("recognises a pick by DDB's spell list flags or by the recorded choice", () => {
    const ids = CharacterSpellFactory.masteredSpellChoiceIds(ddb);
    const flagged: any = { baseLevelAtWill: true, atWillLimitedUseLevel: null, definition: { id: 5 } };
    // DDB's signature pick: isSignatureSpell null, the at-will level set
    const signature: any = { isSignatureSpell: null, atWillLimitedUseLevel: 3, definition: { id: 6 } };
    const chosen: any = { atWillLimitedUseLevel: null, definition: { id: 2001 } };
    const plain: any = { atWillLimitedUseLevel: null, definition: { id: 7 } };
    expect(CharacterSpellFactory.isMasteredSpell(flagged, ids)).toBe(true);
    expect(CharacterSpellFactory.isMasteredSpell(signature, ids)).toBe(true);
    expect(CharacterSpellFactory.isMasteredSpell(chosen, ids)).toBe(true);
    expect(CharacterSpellFactory.isMasteredSpell(plain, ids)).toBe(false);
  });

  it("parses the feature's slot-less pick as an always-prepared slot spell without touching the entry", () => {
    const pick: any = { usesSpellSlot: false, alwaysPrepared: false, atWillLimitedUseLevel: 3, limitedUse: { maxUses: 1, resetType: 1, numberUsed: 1 }, definition: { id: 6, name: "Haste" } };
    const spellbook = CharacterSpellFactory.asMasteredSpellbookSpell(pick);
    expect(spellbook).toMatchObject({ usesSpellSlot: true, alwaysPrepared: true, limitedUse: null, definition: { name: "Haste" } });
    expect(pick.usesSpellSlot).toBe(false);
    expect(pick.limitedUse.numberUsed).toBe(1);
  });

  it("does not drop the picks through the feature spell ignore list", () => {
    const pick: any = { usesSpellSlot: false, limitedUse: null, definition: { name: "Shield" } };
    expect(CharacterSpellFactory.isIgnoredFeatureSpell("Spell Mastery", pick)).toBe(false);
    expect(CharacterSpellFactory.isIgnoredFeatureSpell("Signature Spells", pick)).toBe(false);
  });
});

describe("CharacterSpellFactory.grantAllowsSlotCasting", () => {
  it("allows a slot copy when the trait lets its spells be cast with slots", () => {
    expect(CharacterSpellFactory.grantAllowsSlotCasting(
      "<p>Once you cast it with this trait, you can't do so again until you finish a long rest. You can also cast these spells using any spell slots you have of the appropriate level.</p>",
    )).toBe(true);
    expect(CharacterSpellFactory.grantAllowsSlotCasting("You can also cast it using spell slots you have of 2nd level or higher.")).toBe(true);
  });

  // DDB often sends no slot-castable entry for these, so the text decides
  it("allows one for a spell the feature keeps always prepared or adds to a spell list", () => {
    expect(CharacterSpellFactory.grantAllowsSlotCasting(
      "You always have the Find Familiar spell prepared. Additionally, you can cast it as a Magic action without expending a spell slot.",
    )).toBe(true);
    expect(CharacterSpellFactory.grantAllowsSlotCasting("The spell is added to your Wizard spell list.")).toBe(true);
  });

  it("denies one when the trait only grants the once-per-rest casting", () => {
    expect(CharacterSpellFactory.grantAllowsSlotCasting(
      "<p>You can cast the Bless spell once with this trait, requiring no Material components, and you regain the ability when you finish a long rest.</p>",
    )).toBe(false);
    expect(CharacterSpellFactory.grantAllowsSlotCasting("You can cast it once without expending a spell slot.")).toBe(false);
  });

  it("has no answer without text", () => {
    expect(CharacterSpellFactory.grantAllowsSlotCasting("")).toBeNull();
    expect(CharacterSpellFactory.grantAllowsSlotCasting(undefined)).toBeNull();
  });
});

describe("CharacterSpellFactory.isClassFeatureDuplicate", () => {
  function listed(name: string, level: number, usesSpellSlot: boolean, className = "Magus"): any {
    return {
      name,
      system: { level },
      flags: { ddbimporter: { originalName: name, dndbeyond: { class: className, usesSpellSlot } } },
    };
  }

  function granted(name: string, level: number, usesSpellSlot: boolean, limitedUse: any = null): any {
    return { usesSpellSlot, limitedUse, definition: { name, level } };
  }

  it("matches a subclass cantrip that is also on the class list, though DDB sends it without a slot", () => {
    const classCopy = listed("Hateful Haunting", 0, false);
    expect(CharacterSpellFactory.isClassFeatureDuplicate(granted("Hateful Haunting", 0, false), classCopy, "Magus")).toBe(true);
  });

  it("matches a slot spell granted by a feature, as before", () => {
    const classCopy = listed("Bless", 1, true, "Cleric");
    expect(CharacterSpellFactory.isClassFeatureDuplicate(granted("Bless", 1, true), classCopy, "Cleric")).toBe(true);
  });

  it("keeps a feature's own slot-less or limited casting separate", () => {
    expect(CharacterSpellFactory.isClassFeatureDuplicate(granted("Misty Step", 2, false), listed("Misty Step", 2, true), "Magus")).toBe(false);
    const limited = granted("Thornhold", 0, false, { maxUses: 1, resetType: 2 });
    expect(CharacterSpellFactory.isClassFeatureDuplicate(limited, listed("Thornhold", 0, false), "Magus")).toBe(false);
  });

  it("keeps the same spell from another class", () => {
    expect(CharacterSpellFactory.isClassFeatureDuplicate(granted("Guidance", 0, false), listed("Guidance", 0, false, "Druid"), "Cleric")).toBe(false);
  });
});

describe("CharacterSpellFactory granted spell abilities", () => {
  // spellCastingAbilityId 6 is Charisma; a spell DDB sends without one keeps the class fallback
  function featSpell(name: string, spellCastingAbilityId: number | null, extra: any = {}): any {
    return {
      id: name.length,
      componentId: 900,
      spellCastingAbilityId,
      limitedUse: { maxUses: 1, resetType: 2 },
      usesSpellSlot: false,
      alwaysPrepared: false,
      definition: { name, level: 2, isHomebrew: false },
      ...extra,
    };
  }

  function factory(type: "feat" | "race" | "background", spells: any[]): any {
    const instance = Object.create(CharacterSpellFactory.prototype);
    instance.ddb = { character: { spells: { [type]: spells }, race: { fullName: "Example Species" }, background: null, feats: [] } };
    instance.characterAbilities = { cha: { value: 16 }, wis: { value: 12 } };
    instance.proficiencyModifier = 2;
    instance.spellCounts = {};
    instance._granted = { class: [], feat: [], race: [], background: [], item: [] };
    instance._generated = { class: [], feat: [], race: [], background: [], item: [] };
    instance.getLookup = () => ({ name: "Example Feat", id: 900, data: { definition: { name: "Example Feat", description: "" } } });
    return instance;
  }

  it("stamps DDB's ability on a feat spell", async () => {
    const instance = factory("feat", [featSpell("Example Step", 6), featSpell("Example Sight", null)]);
    await instance.generateFeatSpells();
    expect(instance._granted.feat.map((spell: any) => [spell.name, spell.system.ability]))
      .toEqual([["Example Step", "cha"], ["Example Sight", ""]]);
  });

  it("stamps DDB's ability on species and background spells", async () => {
    const species = factory("race", [featSpell("Example Rebuke", 6)]);
    await species.generateRaceSpells();
    expect(species._granted.race[0].system.ability).toBe("cha");

    const background = factory("background", [featSpell("Example Ward", 5, { limitedUse: null, usesSpellSlot: false })]);
    await background.generateBackgroundSpells();
    expect(background._generated.background[0].system.ability).toBe("wis");
  });

  it("skips the spells of a hidden feat (a disguised Dark Bargain nothing grants)", async () => {
    const instance = factory("feat", [featSpell("Polymorph", 6)]);
    Object.assign(instance.ddb.character, {
      classes: [],
      race: { fullName: "Example Species", racialTraits: [] },
      options: {},
      choices: {},
      feats: [{
        componentId: 54567,
        componentTypeId: 67468084,
        definition: { id: 900, name: "Dark Bargain", categories: [{ tagName: "__DISGUISE_FEAT" }] },
      }],
    });
    instance.ddb.classOptions = [];
    await instance.generateFeatSpells();
    expect(instance._granted.feat).toEqual([]);
    expect(instance._generated.feat).toEqual([]);
  });

  it("stamps it on the slot-castable copy a feat's text asks for", async () => {
    const instance = factory("feat", [featSpell("Example Step", 6)]);
    instance.slots = { spell1: { max: 4 }, spell2: { max: 2 } };
    instance.getLookup = () => ({
      name: "Example Feat",
      id: 900,
      data: { definition: { name: "Example Feat", description: "<p>You can also cast it using spell slots you have of the appropriate level.</p>" } },
    });
    await instance.generateFeatSpells();
    expect(instance._generated.feat.map((spell: any) => spell.system.ability)).toEqual(["cha"]);
  });
});

describe("CharacterSpellFactory.generateSpecialClassSpells feature lookup", () => {
  // feature 299 is on the character; 3050148 is an optional feature that replaces it when taken
  function classSpell(name: string, componentId: number): any {
    return {
      id: name.length,
      componentId,
      componentTypeId: 12168134,
      spellCastingAbilityId: 5,
      limitedUse: { maxUses: 1, resetType: 2 },
      usesSpellSlot: false,
      alwaysPrepared: true,
      definition: { name, level: 2, isHomebrew: false },
    };
  }

  function factory(spells: any[], optionalClassFeatures: any[]): any {
    const instance = Object.create(CharacterSpellFactory.prototype);
    instance.ddb = {
      classOptions: [],
      character: {
        spells: { class: spells },
        optionalClassFeatures,
        options: { class: [] },
        choices: { class: [] },
        classes: [{
          definition: { id: 5, name: "Ranger", classFeatures: [] },
          classFeatures: [{ definition: { id: 299, name: "Example Awareness", classId: 5 } }],
        }],
      },
    };
    instance.character = { flags: { ddbimporter: { dndbeyond: { totalLevels: 20 } } } };
    instance.characterAbilities = { wis: { value: 14 } };
    instance.proficiencyModifier = 2;
    instance.spellCounts = {};
    instance._granted = { class: [], feat: [], race: [], background: [], item: [] };
    instance._generated = { class: [], feat: [], race: [], background: [], item: [] };
    return instance;
  }

  it("skips a spell whose feature the character does not have, quietly", async () => {
    const warn = vi.spyOn(logger, "warn").mockImplementation(() => undefined);
    const instance = factory([classSpell("Example Sense", 3050148)], []);
    await instance.generateSpecialClassSpells();
    expect(instance._granted.class).toEqual([]);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("adds the spell of a taken optional feature through the feature it replaces", async () => {
    const instance = factory([classSpell("Example Sense", 3050148)], [{ classFeatureId: 3050148, affectedClassFeatureId: 299 }]);
    await instance.generateSpecialClassSpells();
    expect(instance._granted.class.map((spell: any) => spell.name)).toEqual(["Example Sense"]);
  });
});

describe("CharacterSpellFactory.filterSpellsByAllowedCategories", () => {
  const phb2024 = (globalThis as any).CONFIG.DDB.sources.find((s: any) => s.id === 145);

  function factory(activeSourceCategories: number[], useHomebrewContent: boolean): any {
    const instance = Object.create(CharacterSpellFactory.prototype);
    instance.ddb = { character: { activeSourceCategories, preferences: { useHomebrewContent } } };
    return instance;
  }

  function spell(name: string, sourceIds: number[], isHomebrew = false): any {
    return {
      prepared: false,
      definition: { name, isHomebrew, sources: sourceIds.map((sourceId) => ({ sourceId })) },
    };
  }

  it("keeps book spells in an active category and drops the rest", () => {
    const result = factory([phb2024.sourceCategoryId], true)
      .filterSpellsByAllowedCategories([spell("Book Spell", [145]), spell("Other Book", [999999])]);
    expect(result.map((s: any) => s.definition.name)).toEqual(["Book Spell"]);
  });

  it("keeps homebrew spells, which DDB sends with no sources, when the character uses homebrew", () => {
    const result = factory([phb2024.sourceCategoryId], true)
      .filterSpellsByAllowedCategories([spell("Homebrew Bolt", [], true)]);
    expect(result.map((s: any) => s.definition.name)).toEqual(["Homebrew Bolt"]);
  });

  it("drops homebrew spells when the character has homebrew content turned off", () => {
    const result = factory([phb2024.sourceCategoryId], false)
      .filterSpellsByAllowedCategories([spell("Homebrew Bolt", [], true)]);
    expect(result).toEqual([]);
  });
});

describe("CharacterSpellFactory.builtFeatureSourceItem", () => {
  const trait = (id: number, identifier: string, isChoice = false, featType = "race"): any => ({
    type: "feat",
    system: { identifier, type: { value: featType } },
    flags: { ddbimporter: { id, ...(isChoice ? { isChoice: true } : {}) } },
  });
  const sourceFor = (features: any[], lookup: any, featType: "race" | "feat" = "race") =>
    CharacterSpellFactory.prototype.builtFeatureSourceItem.call(
      { ddbCharacter: { _characterFeatureFactory: { processed: { features } } } } as any,
      featType,
      lookup,
    );

  it("names the trait merged with its option by the option's identifier", () => {
    // "Cantrip" merged with its pick is "Cantrip: Prestidigitation"
    expect(sourceFor([trait(9, "cantrip-prestidigitation")], { id: 9, name: "Cantrip" }))
      .toBe("feat:cantrip-prestidigitation");
  });

  it("skips separate option documents of the trait", () => {
    expect(sourceFor([trait(9, "cantrip-light", true), trait(9, "cantrip")], { id: 9, name: "Cantrip" }))
      .toBe("feat:cantrip");
  });

  it("falls back to the trait name when no trait document was built", () => {
    expect(sourceFor([], { id: 9, name: "Infernal Legacy" })).toBe("feat:infernal-legacy");
  });

  it("names a feat's only option when its parent is not imported (Dark Bargain)", () => {
    const option = trait(7, "dark-bargain-bestial-awakening", true, "feat");
    expect(sourceFor([option], { id: 7, name: "Dark Bargain" }, "feat")).toBe("feat:dark-bargain-bestial-awakening");
  });

  it("does not take a species trait for a feat with the same DDB id", () => {
    expect(sourceFor([trait(7, "other-trait")], { id: 7, name: "Lucky" }, "feat")).toBe("feat:lucky");
  });
});
