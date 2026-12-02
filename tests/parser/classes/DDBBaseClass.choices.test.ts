// @vitest-environment jsdom
import "../../../src/parser/features/CharacterFeatureFactory";
import DDBBaseClass from "../../../src/parser/classes/DDBBaseClass";
import logger from "../../../src/lib/Logger";
import DDBChoiceFeature from "../../../src/parser/features/DDBChoiceFeature";
import { NON_ITEM_CHOICE_LABELS } from "../../../src/config/dictionary/parsing/features";

const feature = { id: 100, name: "Example Choice", requiredLevel: 3, description: "Choose an option." } as IDDBClassDefinitionFeature;
const choice = (optionIds: number[]) => ({ componentTypeId: 12168134, componentId: 100, type: 3,
  label: "Choose a Level 3 Option", optionValue: null, optionIds, id: "3-1", subType: null, options: [], isOptional: false,
  isInfinite: false, displayOrder: 3, parentChoiceId: null, defaultSubtypes: [], tagConstraints: [],
  itemDefinitionKey: null } satisfies IDDBChoiceEntry);

function stub(siblings: { uuid: string }[] = []) {
  const advancements: I5eAdvancement[] = [];
  const siblingQueries: Record<string, unknown>[] = [];
  const parser = Object.assign(Object.create(DDBBaseClass.prototype) as DDBBaseClass, {
    name: "Example", is2014: false, is2024: true,
    ddbParentClassDefinition: { id: 1 },
    ddbData: { character: { choices: { choiceDefinitions: [{ id: "12168134-3", options: [{ id: 7, label: "Example Option" }] }] } } },
    choiceMap: new Map(), configChoices: {},
    getCompendiumIxByFlags: () => ({ name: "Example Option", uuid: "Compendium.test.features.Item.example" }),
    getCompendiumIxsByFlags: (_compendiums: string[], flags: Record<string, unknown>) => {
      siblingQueries.push(flags);
      return siblings;
    },
    _addFeatureAdvancement: (_feature: IDDBClassDefinitionFeature, advancement: I5eAdvancement) => advancements.push(advancement),
  });
  return { parser, advancements, siblingQueries };
}

describe("class choice placeholders", () => {
  const warnings: unknown[][] = [];
  let original: typeof logger.warn;
  beforeEach(() => {
    original = logger.warn;
    warnings.length = 0;
    logger.warn = (...args) => {
      warnings.push(args);
    };
  });
  afterEach(() => {
    logger.warn = original;
  });

  it("ignores an empty placeholder without resolving its definition", async () => {
    const { parser, advancements } = stub();
    parser.ddbData.character.choices.choiceDefinitions = [];
    await parser._generateFeatureAdvancement(feature, [choice([])]);
    expect(advancements).toEqual([]);
    expect(warnings).toEqual([]);
  });

  it("keeps an available unselected choice without counting the empty placeholder", async () => {
    const { parser, advancements } = stub();
    await parser._generateFeatureAdvancement(feature, [choice([]), choice([7])]);
    expect(advancements).toHaveLength(1);
    expect(advancements[0].configuration).toMatchObject({ choices: { 3: { count: 1 } }, pool: [{ uuid: "Compendium.test.features.Item.example" }] });
    expect(warnings).toEqual([]);
  });

  it("adds the feature's other munched options DDB did not offer, once each", async () => {
    const { parser, advancements, siblingQueries } = stub([
      { uuid: "Compendium.test.features.Item.example" },
      { uuid: "Compendium.test.features.Item.gated" },
    ]);
    await parser._generateFeatureAdvancement(feature, [choice([7])]);
    expect(siblingQueries).toEqual([{ id: 100, isChoice: true, classId: 1, is2024: true }]);
    expect(advancements[0].configuration).toMatchObject({
      pool: [{ uuid: "Compendium.test.features.Item.example" }, { uuid: "Compendium.test.features.Item.gated" }],
    });
  });

  it("adds no munched options when DDB offered none it could resolve", async () => {
    const { parser, advancements, siblingQueries } = stub([{ uuid: "Compendium.test.features.Item.gated" }]);
    await parser._generateFeatureAdvancement(feature, [choice([999])]);
    expect(siblingQueries).toEqual([]);
    expect(advancements).toEqual([]);
  });

  it("still warns when actual option ids cannot be resolved", async () => {
    const { parser, advancements } = stub();
    await parser._generateFeatureAdvancement(feature, [choice([999])]);
    expect(advancements).toEqual([]);
    expect(warnings.some(([message]) => String(message).includes("option Ids: 999"))).toBe(true);
  });

  it("shares ability-only exclusions with choice document generation", () => {
    expect(DDBChoiceFeature.NEVER_CHOICES).toBe(NON_ITEM_CHOICE_LABELS);
    expect(NON_ITEM_CHOICE_LABELS).toEqual(expect.arrayContaining(["Intelligence", "Wisdom", "Charisma"]));
    expect(NON_ITEM_CHOICE_LABELS).not.toContain("Breath Weapon (Cold)");
  });
});

describe("feature advancement owners", () => {
  function owner(features: IDDBClassDefinitionFeature[]) {
    return Object.assign(Object.create(DDBBaseClass.prototype) as DDBBaseClass, {
      data: { system: { advancement: {} } },
      ddbClassDefinition: { id: 1 },
      classFeatures: features,
      ownedFeatureAdvancements: new Map(),
    });
  }

  it("keeps a discarded feature's option choice on the class", () => {
    const pactBoon = { id: 200, name: "Pact Boon", requiredLevel: 3 } as IDDBClassDefinitionFeature;
    const parser = owner([pactBoon]);
    parser._addFeatureAdvancement(pactBoon, { _id: "", type: "ItemChoice", name: "Pact Boon" } as I5eAdvancement);
    expect(parser.ownedFeatureAdvancements.size).toBe(0);
    expect(Object.values(parser.data.system.advancement!).map((a) => a.name)).toEqual(["Pact Boon"]);
  });

  it("holds other feature advancements for the feature's own item", () => {
    const metamagic = { id: 201, name: "Metamagic", requiredLevel: 2 } as IDDBClassDefinitionFeature;
    const parser = owner([metamagic]);
    parser._addFeatureAdvancement(metamagic, { _id: "", type: "ItemChoice", name: "Metamagic" } as I5eAdvancement);
    expect(parser.ownedFeatureAdvancements.get(201)?.advancements).toHaveLength(1);
    expect(Object.keys(parser.data.system.advancement!)).toEqual([]);
  });
});

// Pins which Fighting Style features get the 2024 fighting style feat pool. The Warlord Paragon's
// style is a DDB class option (its own "Fighting Style: X" documents), so its ItemChoice keeps the
// option documents; replacing the pool with the 29 feats left the import's pick unrecorded. A
// Paladin / Ranger / Magus choosing between the feat and its warrior feature must keep the feat
// pool even when the warrior feature was picked and DDB sends no feat (type 6) row.
describe("DDBBaseClass.isClassOptionFightingStyle", () => {
  const choice = (componentId: number, type: number, optionIds: number[] = []): any =>
    ({ componentId, componentTypeId: 12168134, type, optionIds });
  const definition = (options: [number, string][]): any =>
    ({ id: "12168134-3", options: options.map(([id, label]) => ({ id, label })) });

  it("keeps the feat pool for a 2024 core Fighter", () => {
    expect(DDBBaseClass.isClassOptionFightingStyle({ class: [choice(10292232, 6)], choiceDefinitions: [] } as any, 10292232)).toBe(false);
  });

  it("keeps the feat pool when the class option is feat or warrior feature, whichever was picked", () => {
    const featOrWarrior = definition([[1, "Fighting Style feat"], [2, "Druidic Warrior"]]);
    // the feat picked: DDB adds the feat row
    expect(DDBBaseClass.isClassOptionFightingStyle({ class: [choice(10292307, 3, [1, 2]), choice(10292307, 6)], choiceDefinitions: [featOrWarrior] } as any, 10292307)).toBe(false);
    // Druidic Warrior picked: no feat row
    expect(DDBBaseClass.isClassOptionFightingStyle({ class: [choice(10292307, 3, [1, 2])], choiceDefinitions: [featOrWarrior] } as any, 10292307)).toBe(false);
  });

  it("keeps the option documents for a feature offering only its own styles (Warlord Paragon)", () => {
    const styles = definition([[6295221, "Dueling"], [6295222, "Great Weapon Fighting"], [6295223, "Two-Weapon Fighting"], [6295220, "Defense"]]);
    expect(DDBBaseClass.isClassOptionFightingStyle({ class: [choice(13824342, 3, [6295221, 6295222, 6295223, 6295220])], choiceDefinitions: [styles] } as any, 13824342)).toBe(true);
  });

  it("ignores other features' choices", () => {
    expect(DDBBaseClass.isClassOptionFightingStyle({ class: [choice(1, 3, [2])], choiceDefinitions: [] } as any, 13824342)).toBe(false);
  });

  it("keeps the feat pool when the picked options do not resolve or are fixed grants", () => {
    const warrior = { ...choice(10292307, 3, [1]) };
    // no choice definition for the row
    expect(DDBBaseClass.isClassOptionFightingStyle({ class: [warrior], choiceDefinitions: [] } as any, 10292307)).toBe(false);
    // a fixed-grant row, which builds no option pool
    const styles = definition([[1, "Dueling"]]);
    expect(DDBBaseClass.isClassOptionFightingStyle({ class: [{ ...warrior, defaultSubtypes: ["x"] }], choiceDefinitions: [styles] } as any, 10292307)).toBe(false);
  });
});

// The 2024 fighting style pool replaces the generic class-option pool with the fighting style
// feats. The class's own warrior option (Magus Mystic Warrior, Demon Hunter Void Warrior) was in
// the generic pool and must stay; DDB's "Fighting Style feat" wrapper option must not. The
// compendium stubs carry only `index`: `CompendiumCollection.find` sees loaded documents only and
// finds nothing on a character import.
describe("2024 fighting style feat pool", () => {
  function stubClass(className: string, pool: string[], classId = 1, choices: Record<string, unknown> = { class: [], choiceDefinitions: [] }) {
    const feature = { id: 5, name: "Fighting Style", requiredLevel: 2, description: "Choose a style." } as IDDBClassDefinitionFeature;
    const advancement = { _id: "fs", type: "ItemChoice", name: "Fighting Style", configuration: { pool: pool.map((uuid) => ({ uuid })), choices: {} } } as any;
    const featureIndex = [
      { uuid: "f.wrapper", name: "Fighting Style: Fighting Style feat" },
      { uuid: "f.mystic", name: "Fighting Style: Mystic Warrior" },
      { uuid: "f.blessed", name: "Fighting Style: Blessed Warrior", flags: { ddbimporter: { is2024: true, classId: 1 } } },
      // another class's copy (the WoW Death Knight routes to Paladin)
      { uuid: "f.blessed-dk", name: "Blessed Warrior", flags: { ddbimporter: { is2024: true, classId: 2 } } },
      { uuid: "f.void", name: "Fighting Style: Void Warrior" },
    ];
    const parser = Object.assign(Object.create(DDBBaseClass.prototype) as DDBBaseClass, {
      name: className, is2014: false, is2024: true,
      data: { name: className },
      ddbParentClassDefinition: { id: classId },
      classFeatures: [feature],
      configChoices: {},
      ddbData: { character: { choices } },
      ownedFeatureAdvancements: new Map([[5, { advancements: [advancement] }]]),
      _advancementOwnerFeature: (f: IDDBClassDefinitionFeature) => f,
      _compendiums: {
        feats: { index: ["Archery", "Void Warrior"].map((name) => ({ uuid: `feat.${name}`, name, flags: { ddbimporter: { is2014: false, is2024: true } }, system: { type: { subtype: "fightingStyle" } } })) },
        features: { index: featureIndex },
      },
    });
    return { parser, advancement };
  }

  it("keeps the class's own warrior option and drops the feat wrapper", async () => {
    const { parser, advancement } = stubClass("Magus", ["f.wrapper", "f.mystic"]);
    await parser._fightingStyleAdvancement2024();
    expect(advancement.configuration.pool.map((p: any) => p.uuid)).toEqual(["feat.Archery", "feat.Void Warrior", "f.mystic"]);
  });

  it("keeps a class option sharing a feat's name (Demon Hunter Void Warrior grants no feat)", async () => {
    const { parser, advancement } = stubClass("Demon Hunter", ["f.wrapper", "f.void"]);
    await parser._fightingStyleAdvancement2024();
    expect(advancement.configuration.pool.map((p: any) => p.uuid)).toEqual(["feat.Archery", "feat.Void Warrior", "f.void"]);
  });

  it("leaves the option pool of a feature offering its own styles (Warlord Paragon)", async () => {
    const choices = {
      class: [{ componentId: 5, componentTypeId: 12168134, type: 3, optionIds: [1, 2] }],
      choiceDefinitions: [{ id: "12168134-3", options: [{ id: 1, label: "Dueling" }, { id: 2, label: "Defense" }] }],
    };
    const { parser, advancement } = stubClass("Warlord", ["f.dueling", "f.defense"], 1, choices);
    await parser._fightingStyleAdvancement2024();
    expect(advancement.configuration.pool.map((p: any) => p.uuid)).toEqual(["f.dueling", "f.defense"]);
  });

  it("adds the class's own Blessed Warrior when the option pool lacks it, never another class's", async () => {
    const paladin = stubClass("Paladin", ["f.wrapper"]);
    await paladin.parser._fightingStyleAdvancement2024();
    expect(paladin.advancement.configuration.pool.map((p: any) => p.uuid)).toEqual(["feat.Archery", "feat.Void Warrior", "f.blessed"]);
    // a Death Knight (routed to Paladin) keeps its own option and gets no Paladin copy
    const knight = stubClass("Death Knight", ["f.wrapper", "f.blessed-dk"], 2);
    await knight.parser._fightingStyleAdvancement2024();
    expect(knight.advancement.configuration.pool.map((p: any) => p.uuid)).toEqual(["feat.Archery", "feat.Void Warrior", "f.blessed-dk"]);
    // the fallback finds a Death Knight's own copy by class id
    const fallback = stubClass("Death Knight", ["f.wrapper"], 2);
    await fallback.parser._fightingStyleAdvancement2024();
    expect(fallback.advancement.configuration.pool.map((p: any) => p.uuid)).toEqual(["feat.Archery", "feat.Void Warrior", "f.blessed-dk"]);
    // a class with no copy of its own gets none
    const other = stubClass("Death Knight", ["f.wrapper"], 3);
    await other.parser._fightingStyleAdvancement2024();
    expect(other.advancement.configuration.pool.map((p: any) => p.uuid)).toEqual(["feat.Archery", "feat.Void Warrior"]);
  });

  it("adds the Paladin's Blessed Warrior once when the generic pool already holds it", async () => {
    const { parser, advancement } = stubClass("Paladin", ["f.wrapper", "f.blessed"]);
    await parser._fightingStyleAdvancement2024();
    expect(advancement.configuration.pool.map((p: any) => p.uuid)).toEqual(["feat.Archery", "feat.Void Warrior", "f.blessed"]);
  });
});
