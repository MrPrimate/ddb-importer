// @vitest-environment jsdom
// Pins the hand-written subclass advancement fixes in DDBSubClass._fixes that no DDB
// data drives: they run against a minimal stand-in for the parser instance so the tests
// do not need a full character payload.

// the class parsers sit in an import cycle with AdvancementHelper; loading the feature
// factory first resolves it the way the production entry point does
import "../../../src/parser/features/CharacterFeatureFactory";
import AdvancementHelper from "../../../src/parser/advancements/AdvancementHelper";
import DDBSubClass from "../../../src/parser/classes/DDBSubClass";
import { setMockSettings } from "../../_setup/foundryMocks";

function makeSubClassStub(name: string, { is2014 = false, classFeatures = [] as Partial<IDDBClassDefinitionFeature>[] } = {}): any {
  const stub: any = {
    data: { name, system: { advancement: {} } },
    is2014,
    is2024: !is2014,
    spellLinks: [],
    classFeatures,
    ddbClassDefinition: { id: 1 },
    ownedFeatureAdvancements: new Map(),
  };
  Object.defineProperty(stub, "_advancementData", {
    get() {
      return stub.data.system.advancement;
    },
  });
  for (const method of ["_addAdvancement", "_addAdvancementToFeature", "_addFeatureAdvancement", "_advancementOwnerFeature"] as const) {
    stub[method] = DDBSubClass.prototype[method];
  }
  return stub;
}

describe("DDBSubClass._wizardFixes", () => {
  const originalLookup = AdvancementHelper.getCompendiumSpellUuidsFromNames;
  let requested: { names: string[]; use2024Spells: boolean }[] = [];

  beforeEach(() => {
    requested = [];
    AdvancementHelper.getCompendiumSpellUuidsFromNames = async (names, { use2024Spells = false } = {}) => {
      requested.push({ names, use2024Spells });
      return names.map((name) => {
        const id = name.replace(/\s/g, "");
        return { _id: id, name, img: "", uuid: `Compendium.test.spells.Item.${id}` };
      });
    };
  });

  afterEach(() => {
    AdvancementHelper.getCompendiumSpellUuidsFromNames = originalLookup;
  });

  it("grants Find Familiar to the 2024 Necromancer spellbook at level 3", async () => {
    const stub = makeSubClassStub("Necromancer");
    await DDBSubClass.prototype._wizardFixes.call(stub);

    const advancements = Object.values(stub.data.system.advancement) as any[];
    expect(advancements).toHaveLength(1);
    const [grant] = advancements;
    expect(grant.type).toBe("ItemGrant");
    expect(grant.name).toBe("Necromancy Spellbook");
    expect(grant.level).toBe(3);
    expect(grant.configuration.type).toBe("spell");
    expect(grant.configuration.items).toEqual([
      { uuid: "Compendium.test.spells.Item.FindFamiliar", optional: false },
    ]);
    // a spellbook entry, not an always-prepared spell
    expect(grant.configuration.spell).toMatchObject({
      method: "spell",
      prepared: CONFIG.DND5E.spellPreparationStates.unprepared.value,
      uses: { max: "", per: "", requireSlot: true },
    });
    expect(requested).toEqual([{ names: ["Find Familiar"], use2024Spells: true }]);
    expect(stub.spellLinks).toHaveLength(1);
    expect(stub.spellLinks[0]).toMatchObject({ type: "grant", advancementId: grant._id, level: 3 });
  });

  it("holds the grant for the Necromancy Spellbook feature when the subclass has it", async () => {
    const spellbook = { id: 42, name: "Necromancy Spellbook", requiredLevel: 3 };
    const stub = makeSubClassStub("Necromancer", { classFeatures: [spellbook] });
    await DDBSubClass.prototype._wizardFixes.call(stub);

    expect(stub.data.system.advancement).toEqual({});
    const owned = stub.ownedFeatureAdvancements.get(42);
    expect(owned.feature).toBe(spellbook);
    expect(owned.advancements).toHaveLength(1);
    expect(owned.advancements[0]).toMatchObject({ type: "ItemGrant", name: "Necromancy Spellbook", level: 3 });
  });

  it("leaves the 2014 School of Necromancy alone", async () => {
    const stub = makeSubClassStub("School of Necromancy", { is2014: true });
    await DDBSubClass.prototype._wizardFixes.call(stub);
    expect(stub.data.system.advancement).toEqual({});
    expect(requested).toEqual([]);
  });

  it("ignores other wizard subclasses", async () => {
    const stub = makeSubClassStub("Evoker");
    await DDBSubClass.prototype._wizardFixes.call(stub);
    expect(stub.data.system.advancement).toEqual({});
  });
});

// Pins the Misfortune Bringer scale fixes: DDB's levelScale on Misfortunist counts Misfortunes
// known and has no Jinx Points scale; Steal Luck only records its level 17 value.
describe("DDBSubClass.SPECIAL_ADVANCEMENTS Misfortune Bringer", () => {
  /** Mirrors DDBBaseClass._generateScaleValueAdvancementsFromFeatures: extras first, then fixes. */
  function applySpecial(name: string, generated: any): { advancement: any; extras: any[] } {
    const special = DDBSubClass.SPECIAL_ADVANCEMENTS[name];
    const extras = special.additionalAdvancements
      ? (special.additionalFunctions ?? []).map((fn) => fn(generated))
      : [];
    let advancement = generated;
    if (special.fixFunction) advancement = special.fixFunction(advancement, special.functionArgs);
    for (const fix of special.fixFunctions ?? []) advancement = fix.fn(advancement, fix.args);
    return { advancement, extras };
  }

  it("renames the known-count scale and adds Jinx Points", () => {
    const generated = {
      name: "Misfortunist",
      configuration: { identifier: "misfortunist", type: "number", scale: { 3: { value: 2 }, 9: { value: 3 }, 13: { value: 4 }, 17: { value: 5 } } },
    };
    const { advancement, extras } = applySpecial("Misfortunist", generated);
    expect(advancement.name).toBe("Misfortunes Known");
    expect(advancement.configuration.identifier).toBe("misfortunes-known");
    expect(advancement.configuration.scale["17"]).toEqual({ value: 5 });
    expect(extras).toHaveLength(1);
    expect(extras[0].name).toBe("Jinx Points");
    expect(extras[0].configuration).toMatchObject({
      identifier: "jinx-points",
      type: "number",
      scale: { 3: { value: 4 }, 13: { value: 6 } },
    });
  });

  it("adds Jinx Points to the 2014 printing, whose Misfortunist has no level scale", () => {
    const added: any[] = [];
    const fakeClass = {
      classFeatures: [{ name: "Misfortunist", levelScales: [] }, { name: "Cunning Action", levelScales: [] }],
      SPECIAL_ADVANCEMENTS: DDBSubClass.SPECIAL_ADVANCEMENTS,
      NOT_ADVANCEMENT_FOR_FEATURE: [],
      NO_ADVANCEMENT_2014: [],
      NO_ADVANCEMENT_2024: [],
      is2014: true,
      _addAdvancements: (advancements: any[]) => added.push(...advancements),
    };
    (DDBSubClass.prototype as any)._generateScaleValueAdvancementsFromFeatures.call(fakeClass);
    expect(added).toHaveLength(1);
    expect(added[0].name).toBe("Jinx Points");
    expect(added[0].configuration).toMatchObject({ identifier: "jinx-points", scale: { 3: { value: 4 }, 13: { value: 6 } } });
  });

  it("gives Steal Luck its level 9 single use", () => {
    const generated = {
      name: "Steal Luck",
      configuration: { identifier: "steal-luck", type: "number", scale: { 17: { value: 3 } } },
    };
    const { advancement, extras } = applySpecial("Steal Luck", generated);
    expect(extras).toEqual([]);
    expect(advancement.configuration.identifier).toBe("steal-luck");
    expect(advancement.configuration.scale).toEqual({ 9: { value: 1 }, 17: { value: 3 } });
  });
});

// Pins the Fortune Rogue (OTFY) scales: DDB sends no level scale for either feature, only the
// resolved action uses, so both are built by hand.
describe("DDBSubClass.SPECIAL_ADVANCEMENTS Fortune Rogue", () => {
  it("builds the Fortune Dice and Fortuitous Rolls scales for features with no level scale", () => {
    const added: any[] = [];
    const fakeClass = {
      classFeatures: [
        { name: "Beyond Coincidence", levelScales: [] },
        { name: "Boon of Fortuity", levelScales: [] },
        { name: "Cup Half Full", levelScales: [] },
      ],
      SPECIAL_ADVANCEMENTS: DDBSubClass.SPECIAL_ADVANCEMENTS,
      NOT_ADVANCEMENT_FOR_FEATURE: [],
      NO_ADVANCEMENT_2014: [],
      NO_ADVANCEMENT_2024: [],
      is2014: false,
      _addAdvancements: (advancements: any[]) => added.push(...advancements),
    };
    (DDBSubClass.prototype as any)._generateScaleValueAdvancementsFromFeatures.call(fakeClass);
    expect(added.map((a) => a.configuration.identifier)).toEqual(["fortune-dice", "fortuitous-rolls"]);
    expect(added[0].configuration.scale).toEqual({
      3: { value: 2 }, 5: { value: 3 }, 7: { value: 4 }, 9: { value: 5 }, 11: { value: 6 },
      13: { value: 7 }, 15: { value: 8 }, 17: { value: 9 }, 19: { value: 10 },
    });
    expect(added[1].configuration.scale).toEqual({ 13: { value: 2 }, 17: { value: 3 } });
  });
});

// Pins the Noble's Presence (Warlord, KibblesTasty) Destined Leader dice: DDB keeps them as a
// separate 3-use pool with no level scale; the Leadership Dice enricher adds this scale to the pool.
describe("DDBSubClass.SPECIAL_ADVANCEMENTS Noble's Presence", () => {
  it("builds the Bonus Leadership Dice scale for Destined Leader", () => {
    const added: any[] = [];
    const fakeClass = {
      classFeatures: [{ name: "Destined Leader", levelScales: [] }],
      SPECIAL_ADVANCEMENTS: DDBSubClass.SPECIAL_ADVANCEMENTS,
      NOT_ADVANCEMENT_FOR_FEATURE: [],
      NO_ADVANCEMENT_2014: [],
      NO_ADVANCEMENT_2024: [],
      is2014: false,
      _addAdvancements: (advancements: any[]) => added.push(...advancements),
    };
    (DDBSubClass.prototype as any)._generateScaleValueAdvancementsFromFeatures.call(fakeClass);
    expect(added.map((a) => a.configuration.identifier)).toEqual(["bonus-leadership-dice"]);
    expect(added[0].configuration.scale).toEqual({ 3: { value: 1 }, 9: { value: 2 }, 15: { value: 3 } });
  });
});

// Pins the Circle of Vermin (D&D Beyond Drops) Greater Vigor hit points: three times the druid level
// from level 6, zero before it so the swarm familiar summon's bonus formulas resolve at level 3.
describe("DDBSubClass.SPECIAL_ADVANCEMENTS Circle of Vermin", () => {
  it("builds the Greater Vigor scale for Strengthened Swarm", () => {
    const added: any[] = [];
    const fakeClass = {
      classFeatures: [{ name: "Strengthened Swarm", levelScales: [] }],
      SPECIAL_ADVANCEMENTS: DDBSubClass.SPECIAL_ADVANCEMENTS,
      NOT_ADVANCEMENT_FOR_FEATURE: [],
      NO_ADVANCEMENT_2014: [],
      NO_ADVANCEMENT_2024: [],
      is2014: false,
      _addAdvancements: (advancements: any[]) => added.push(...advancements),
    };
    (DDBSubClass.prototype as any)._generateScaleValueAdvancementsFromFeatures.call(fakeClass);
    expect(added.map((a) => a.configuration.identifier)).toEqual(["greater-vigor"]);
    const scale = added[0].configuration.scale;
    expect(scale[3]).toEqual({ value: 0 });
    expect(scale[5]).toBeUndefined();
    for (let level = 6; level <= 20; level++) {
      expect(scale[level]).toEqual({ value: level * 3 });
    }
  });
});

describe("DDBSubClass rules version", () => {
  const source = (sourceId: number) => ({ sourceId, sourceType: 1, pageNumber: null });

  function processSources(subclass: Record<string, unknown>, parentSourceId: number) {
    const stub: any = {
      isSubClass: true,
      ddbClassDefinition: subclass,
      ddbParentClassDefinition: { sources: [source(parentSourceId)] },
    };
    DDBSubClass.prototype._processSources.call(stub);
    return stub.is2014 as boolean;
  }

  afterEach(() => {
    setMockSettings({ rulesVersion: "modern" }, "dnd5e");
  });

  it.each([
    ["2014", 2, true],
    ["2024", 145, false],
  ] as const)("plays an unsourced homebrew subclass by its %s class's rules in either world", (_label, parentSourceId, is2014) => {
    for (const systemRules of ["modern", "legacy"]) {
      setMockSettings({ rulesVersion: systemRules }, "dnd5e");
      expect(processSources({ sources: [], isHomebrew: true }, parentSourceId)).toBe(is2014);
    }
  });

  it("files a sourced subclass by its own books", () => {
    expect(processSources({ sources: [source(145)] }, 2)).toBe(false);
  });
});
