// @vitest-environment jsdom
// Pins the class SPECIAL_ADVANCEMENTS renames that move a DDB feature scale onto the identifier
// official dnd5e content rolls, through the same lookup the feature and description parsers use.

// the class parsers sit in an import cycle with AdvancementHelper; loading the feature
// factory first resolves it the way the production entry point does
import "../../../src/parser/features/CharacterFeatureFactory";
import DDBBaseClass from "../../../src/parser/classes/DDBBaseClass";
import DDBClass from "../../../src/parser/classes/DDBClass";
import DDBDataUtils from "../../../src/parser/lib/DDBDataUtils";

const favoredFoeScales = [
  { level: 1, description: "", fixedValue: null, dice: { diceCount: 1, diceValue: 4, fixedValue: null, diceString: "1d4" } },
  { level: 6, description: "", fixedValue: null, dice: { diceCount: 1, diceValue: 6, fixedValue: null, diceString: "1d6" } },
  { level: 14, description: "", fixedValue: null, dice: { diceCount: 1, diceValue: 8, fixedValue: null, diceString: "1d8" } },
];

const martialArtsScales = [
  { level: 4, description: "", fixedValue: null, dice: { diceCount: 1, diceValue: 4, fixedValue: null, diceString: "1d4" } },
  { level: 5, description: "", fixedValue: null, dice: { diceCount: 1, diceValue: 6, fixedValue: null, diceString: "1d6" } },
];

function makeDDB(classId: number, className: string): any {
  return {
    character: {
      classes: [
        {
          definition: { id: classId, name: className, classFeatures: [] },
          subclassDefinition: null,
          classFeatures: [],
          level: 20,
          isStartingClass: true,
        },
      ],
      options: { class: [], race: [], feat: [] },
      choices: { class: [], race: [], feat: [] },
      modifiers: { class: [], race: [], background: [], item: [], feat: [], condition: [] },
      optionalClassFeatures: [],
      characterValues: [],
    },
    classOptions: [],
  };
}

describe("DDBClass.SPECIAL_ADVANCEMENTS", () => {
  it("renames the Favored Foe scale to the official ranger die", () => {
    expect(DDBClass.SPECIAL_ADVANCEMENTS["Favored Foe"].functionArgs).toEqual({
      newName: "Favored Foe Die",
      identifier: "die",
    });
  });

  it("links the bare Favored Foe option definition to @scale.ranger.die", () => {
    const option: any = { id: 3035739, name: "Favored Foe", classId: 5, levelScales: favoredFoeScales };
    expect(DDBDataUtils.getScaleValueString(makeDDB(5, "Ranger"), option)).toEqual({
      name: "Favored Foe",
      value: "@scale.ranger.die",
      rollable: true,
      dice: true,
      current: null,
    });
  });

  it("builds no scale from Quickened Healing and links it to the Martial Arts die", () => {
    expect(DDBBaseClass.NOT_ADVANCEMENT_FOR_FEATURE).toContain("Quickened Healing");
    expect(DDBClass.SPECIAL_ADVANCEMENTS["Quickened Healing"].functionArgs).toEqual({ identifier: "die" });
    const option: any = { id: 3035384, name: "Quickened Healing", classId: 2, levelScales: martialArtsScales };
    expect(DDBDataUtils.getScaleValueString(makeDDB(2, "Monk"), option)).toEqual({
      name: "Quickened Healing",
      value: "@scale.monk.die",
      rollable: true,
      dice: true,
      current: null,
    });
  });
});

// Pins the Warlord (KibblesTasty) Leadership Dice scales: DDB's scale is the pool (2d6 at level 2
// up to 20d12); the per-turn spending limit has no DDB scale and is built beside it.
describe("DDBClass.SPECIAL_ADVANCEMENTS Warlord", () => {
  const leadershipScales = Array.from({ length: 19 }, (_, i) => {
    const level = i + 2;
    const faces = level >= 17 ? 12 : level >= 13 ? 10 : level >= 9 ? 8 : 6;
    return { level, description: "", fixedValue: null, dice: { diceCount: level, diceValue: faces, fixedValue: null, diceString: `${level}d${faces}` } };
  });

  function generate(levelScales: any[]): any[] {
    const added: any[] = [];
    const fakeClass = {
      classFeatures: [{ id: 13824292, name: "Leadership Dice", levelScales }],
      SPECIAL_ADVANCEMENTS: DDBClass.SPECIAL_ADVANCEMENTS,
      NOT_ADVANCEMENT_FOR_FEATURE: [],
      NO_ADVANCEMENT_2014: [],
      NO_ADVANCEMENT_2024: [],
      is2014: false,
      ddbData: makeDDB(2937594, "Warlord"),
      ddbClass: { level: 20 },
      _addAdvancements: (advancements: any[]) => added.push(...advancements),
      _addFeatureAdvancement: () => undefined,
    };
    (DDBClass.prototype as any)._generateScaleValueAdvancementsFromFeatures.call(fakeClass);
    return added;
  }

  it("adds the Leadership Dice Limit scale beside DDB's Leadership Dice scale", () => {
    const added = generate(leadershipScales);
    expect(added.map((a) => a.configuration.identifier)).toEqual(["leadership-dice", "leadership-limit"]);
    expect(added[0].configuration.scale[20]).toMatchObject({ number: 20, faces: 12 });
    expect(added[1].configuration.scale).toEqual({ 2: { value: 1 }, 6: { value: 2 }, 11: { value: 3 }, 17: { value: 4 } });
  });

  it("builds both scales, in DDB's shape, for a capture without the DDB scale", () => {
    const added = generate([]);
    expect(added.map((a) => [a.configuration.identifier, a.configuration.type])).toEqual([
      ["leadership-dice", "dice"],
      ["leadership-limit", "number"],
    ]);
    expect(added[0].configuration.scale[2]).toEqual({ number: 2, faces: 6 });
    expect(added[0].configuration.scale[9]).toEqual({ number: 9, faces: 8 });
    expect(added[0].configuration.scale[20]).toEqual({ number: 20, faces: 12 });
  });
});
