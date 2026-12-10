// @vitest-environment jsdom
import { DDBInfusion } from "../../../src/parser/features/DDBInfusion";
import DDBSummonsManager from "../../../src/parser/companions/DDBSummonsManager";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";
import { makeRawCharacter } from "../../_fixtures/ddb/factories";

function makeDdbData(): IDDBData {
  return {
    character: {
      classes: [
        {
          level: 6,
          definition: { name: "Artificer", id: 252717 },
          subclassDefinition: null,
        },
      ],
      modifiers: { class: [], feat: [], item: [], race: [], background: [], condition: [] },
      actions: { class: [], feat: [], item: [], race: [] },
      choices: { class: [], feat: [], item: [], race: [], background: [] },
      options: { class: [], feat: [], item: [], race: [] },
      inventory: [],
      customValues: [],
      stats: [
        { id: 1, value: 10 },
        { id: 2, value: 14 },
        { id: 3, value: 14 },
        { id: 4, value: 18 },
        { id: 5, value: 12 },
        { id: 6, value: 10 },
      ],
      bonusStats: [],
      overrideStats: [],
    },
    infusions: {
      item: [],
    },
  } as unknown as IDDBData;
}

function makeInfusionDef(overrides: Record<string, any> = {}): IDDBInfusionDefinition {
  return {
    id: 1001,
    definitionKey: "infusion:1001",
    name: "Enhanced Weapon",
    description: "<p>This magic weapon grants a +1 bonus to attack and damage rolls made with it.</p>",
    snippet: "A simple or martial weapon gains a +1 bonus to attack and damage rolls.",
    type: "augment",
    modifierDataType: "granted",
    level: 2,
    requiresAttunement: false,
    allowDuplicates: false,
    sourceId: 49,
    sourcePageNumber: 62,
    modifierData: [
      {
        id: "mod-group-1",
        minLevel: 2,
        maxLevel: 9,
        modifiers: [
          {
            type: "bonus",
            subType: "magic",
            value: 1,
            fixedValue: 1,
            friendlyTypeName: "Bonus",
            friendlySubtypeName: "Magic",
            restriction: "",
          },
        ],
      },
    ],
    ...overrides,
  } as unknown as IDDBInfusionDefinition;
}

describe("DDBInfusion", () => {
  beforeEach(() => {
    installActivityConfigStubs();
    vi.spyOn(DDBSummonsManager.prototype, "init").mockResolvedValue(undefined);
    vi.spyOn(DDBInfusion.prototype, "compendiumInit").mockResolvedValue(undefined);
    vi.spyOn(DDBInfusion.prototype, "addInfusionsToCompendium").mockResolvedValue([]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("builds an augment weapon infusion with enchant activity, magicalBonus, mgc property, and nameIdPostfix", async () => {
    const plain = new DDBInfusion({
      ddbData: makeDdbData(),
      rawCharacter: makeRawCharacter(),
      ddbInfusion: makeInfusionDef(),
      addToCompendium: false,
    });
    const postfixed = new DDBInfusion({
      ddbData: makeDdbData(),
      rawCharacter: makeRawCharacter(),
      ddbInfusion: makeInfusionDef(),
      addToCompendium: false,
      nameIdPostfix: "v2",
    });
    await plain.build();

    expect(plain.data._id).not.toBe(postfixed.data._id);
    expect(plain.data.name).toBe("Infusion: Enhanced Weapon");
    expect(plain.data.system.identifier).toBe("enhanced-weapon");
    const featSystem = plain.data.system as I5eFeatSystemData;
    expect(featSystem.prerequisites?.level).toBe(2);
    expect(featSystem.requirements?.trim()).toBe("2nd-level Artificer");
    expect(plain.activityType).toBe("enchant");

    const activities = Object.values(plain.data.system.activities ?? {}) as any[];
    expect(activities).toHaveLength(1);
    expect(activities[0].type).toBe("enchant");

    expect(plain.data.effects.length).toBeGreaterThan(0);
    const changes = plain.data.effects[0].system?.changes ?? [];
    expect(changes).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: "system.magicalBonus", value: "1" }),
      expect.objectContaining({ key: "system.properties", value: "mgc" }),
    ]));
    expect(activities[0].effects.some((e: any) => e._id === plain.data.effects[0]._id)).toBe(true);
  });

  it("computes class-level min/max level bands and adds attunement override when required", async () => {
    const infusion = new DDBInfusion({
      ddbData: makeDdbData(),
      rawCharacter: makeRawCharacter(),
      ddbInfusion: makeInfusionDef({
        id: 1002,
        name: "Enhanced Defense",
        modifierDataType: "class-level",
        requiresAttunement: true,
        modifierData: [
          {
            id: "band-1",
            value: 2,
            modifiers: [
              {
                type: "bonus",
                subType: "armor-class",
                value: 1,
                fixedValue: 1,
                friendlyTypeName: "Bonus",
                friendlySubtypeName: "Armor Class",
                restriction: "",
              },
            ],
          },
          {
            id: "band-2",
            value: 10,
            modifiers: [
              {
                type: "bonus",
                subType: "armor-class",
                value: 2,
                fixedValue: 2,
                friendlyTypeName: "Bonus",
                friendlySubtypeName: "Armor Class",
                restriction: "",
              },
            ],
          },
        ],
      }),
      addToCompendium: false,
    });
    await infusion.build();

    expect(infusion.data.effects).toHaveLength(2);
    const activity = Object.values(infusion.data.system.activities ?? {})[0] as any;
    expect(activity.effects.map((e: any) => e.level)).toEqual([
      { min: 2, max: 9 },
      { min: 10, max: null },
    ]);

    const firstChanges = infusion.data.effects[0].system?.changes ?? [];
    expect(firstChanges).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: "system.armor.magicalBonus", value: "1" }),
      expect.objectContaining({ key: "system.attunement", value: "required" }),
      expect.objectContaining({ key: "system.properties", value: "mgc" }),
    ]));
    const secondChanges = infusion.data.effects[1].system?.changes ?? [];
    expect(secondChanges).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: "system.armor.magicalBonus", value: "2" }),
    ]));
  });

  it("maps creature infusions to summon activities without enchantment effects", async () => {
    const infusion = new DDBInfusion({
      ddbData: makeDdbData(),
      rawCharacter: makeRawCharacter(),
      ddbInfusion: makeInfusionDef({
        id: 1003,
        name: "Homunculus Servant",
        type: "creature",
        modifierData: [],
      }),
      addToCompendium: false,
    });
    await infusion.build();

    expect(infusion.activityType).toBe("summon");
    const activities = Object.values(infusion.data.system.activities ?? {}) as any[];
    expect(activities[0].type).toBe("summon");
    expect(infusion.data.effects).toEqual([]);
  });

  it("builds a fallback stub enchantment effect with replicate naming and allowMagical when modifierData is empty", async () => {
    const infusion = new DDBInfusion({
      ddbData: makeDdbData(),
      rawCharacter: makeRawCharacter(),
      ddbInfusion: makeInfusionDef({
        id: 1004,
        name: "Replicate Magic Item",
        type: "replicate",
        modifierData: [],
      }),
      addToCompendium: false,
    });
    await infusion.build();

    expect(infusion.activityType).toBe("enchant");
    expect(infusion.data.effects).toHaveLength(1);
    const changes = infusion.data.effects[0].system?.changes ?? [];
    expect(changes).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: "name", value: ": Replicated [Infusion]" }),
      expect.objectContaining({ key: "system.properties", value: "mgc" }),
    ]));
    const activity = Object.values(infusion.data.system.activities ?? {})[0] as any;
    expect(activity.restrictions?.allowMagical).toBe(true);
    expect(activity.effects).toHaveLength(1);
  });
});
