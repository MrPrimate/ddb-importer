// @vitest-environment jsdom
import "../../../src/parser/features/CharacterFeatureFactory";
import DDBRace from "../../../src/parser/race/DDBRace";
import type DDBCharacter from "../../../src/parser/DDBCharacter";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

function makeRaceCharacter(raceOverrides: Record<string, any> = {}, options: { isMuncher?: boolean } = {}): DDBCharacter {
  const race = {
    fullName: "Aarakocra",
    baseName: "Aarakocra",
    baseRaceName: "Aarakocra",
    isLegacy: false,
    isSubRace: false,
    isHomebrew: false,
    groupIds: [],
    sizeId: 4, // Medium
    weightSpeeds: {
      normal: { walk: 30, fly: 30, burrow: 0, climb: 0, swim: 0 },
    },
    racialTraits: [],
    description: "<p>A winged species.</p>",
    sources: [{ sourceId: 145, pageNumber: 1, sourceType: 1 }],
    ...raceOverrides,
  };
  return {
    isMuncher: options.isMuncher ?? false,
    source: {
      ddb: {
        character: {
          race,
          classes: [],
          modifiers: { race: [], class: [], feat: [], item: [], background: [], condition: [] },
          options: { race: [] },
          choices: { race: [] },
        },
      },
    },
  } as unknown as DDBCharacter;
}

describe("DDBRace construction and build", () => {
  beforeEach(() => {
    installActivityConfigStubs();
  });

  it("sets movement speeds and 2024 ruleset in constructor and parses Creature Type on build()", async () => {
    const ddbCharacter = makeRaceCharacter({
      weightSpeeds: { normal: { walk: 30, fly: 35, swim: 20, climb: 0, burrow: 0 } },
      racialTraits: [
        {
          definition: {
            id: 1,
            name: "Creature Type",
            description: "<p>You are a Fey.</p>",
            snippet: "",
            hideInSheet: false,
            hideInBuilder: false,
          },
        },
      ],
    });

    const race = new DDBRace({ ddbCharacter, compendiumRacialTraits: [] });
    expect(race.is2024).toBe(true);
    expect(race.data.system.movement).toMatchObject({
      units: "ft",
      speeds: { walk: "30", fly: "35", swim: "20" },
    });

    await race.build();
    expect(race.data.system.type?.value).toBe("fey");
  });

  it("adds a Size advancement matching sizeId including Medium-or-Small (id 10)", () => {
    const smallRace = new DDBRace({
      ddbCharacter: makeRaceCharacter({
        fullName: "Halfling",
        baseName: "Halfling",
        baseRaceName: "Halfling",
        sizeId: 3, // Small
      }),
      compendiumRacialTraits: [],
    });

    const smallSizeAdv = Object.values(smallRace.data.system.advancement ?? {}).find((a: any) => a.type === "Size");
    expect(smallSizeAdv).toBeDefined();
    expect((smallSizeAdv as any).configuration.sizes).toEqual(["sm"]);

    const choiceRace = new DDBRace({
      ddbCharacter: makeRaceCharacter({
        fullName: "Eladrin",
        baseName: "Eladrin",
        baseRaceName: "Eladrin",
        sizeId: 10, // Medium or Small
      }),
      compendiumRacialTraits: [],
    });

    const choiceSizeAdv = Object.values(choiceRace.data.system.advancement ?? {}).find((a: any) => a.type === "Size");
    expect((choiceSizeAdv as any).configuration.sizes).toEqual(["med", "sm"]);
  });

  it("sets flight speed equal to walking speed when a Flight trait grants it without weightSpeeds.fly", async () => {
    const race = new DDBRace({
      ddbCharacter: makeRaceCharacter({
        weightSpeeds: { normal: { walk: 30, fly: 0, burrow: 0, climb: 0, swim: 0 } },
        racialTraits: [
          {
            definition: {
              id: 3,
              name: "Flight",
              description: "<p>Because of your wings, you have a flying speed equal to your walking speed.</p>",
              snippet: "",
            },
          },
        ],
      }),
      compendiumRacialTraits: [],
    });
    await race.build();

    expect(race.data.system.movement?.speeds?.fly).toBe("30");
  });

  it("classifies 2014 ruleset from sourceId", () => {
    const legacy = new DDBRace({
      ddbCharacter: makeRaceCharacter({
        fullName: "Elf",
        baseName: "Elf",
        baseRaceName: "Elf",
        sources: [{ sourceId: 1, pageNumber: 21, sourceType: 1 }],
      }),
      compendiumRacialTraits: [],
    });
    expect(legacy.is2014).toBe(true);
    expect(legacy.is2024).toBe(false);
  });

  it("maps species names to race groups without grouping Half-Elf under Elf", () => {
    expect(DDBRace.getGroupName([], "Eladrin")).toBe("Elf");
    expect(DDBRace.getGroupName([], "Half-Elf")).toBe("Half-Elf");
  });
});
