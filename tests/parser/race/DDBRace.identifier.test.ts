// @vitest-environment jsdom
import "../../../src/parser/features/CharacterFeatureFactory";
import DDBRace from "../../../src/parser/race/DDBRace";
import type DDBCharacter from "../../../src/parser/DDBCharacter";

/**
 * The species identifier follows the official content's plain slug: a legacy species the muncher
 * tags with its book ("Dragonborn (PHB)") keeps the tag out of the identifier.
 */
describe("DDBRace identifier", () => {
  const build = ({ fullName, isLegacy, isMuncher }: { fullName: string; isLegacy: boolean; isMuncher: boolean }) => {
    const race = {
      fullName,
      baseName: fullName,
      baseRaceName: fullName,
      isLegacy,
      isSubRace: false,
      isHomebrew: false,
      groupIds: [],
      racialTraits: [],
      description: "",
      sources: [{ sourceId: 1, pageNumber: 1, sourceType: 1 }],
    };
    const ddbCharacter = {
      isMuncher,
      source: { ddb: { character: { race, options: { race: [] }, choices: { race: [] } } } },
    } as unknown as DDBCharacter;
    return new DDBRace({ ddbCharacter, compendiumRacialTraits: [] });
  };

  it("leaves the muncher's legacy book tag out of the identifier", () => {
    const race = build({ fullName: "Dragonborn", isLegacy: true, isMuncher: true });
    expect(race.data.name).toMatch(/^Dragonborn \(.+\)$/);
    expect(race.data.system.identifier).toBe("dragonborn");
  });

  it("keeps DDB's own bracketed name", () => {
    const race = build({ fullName: "Gray Dwarf (Duergar)", isLegacy: false, isMuncher: true });
    expect(race.data.name).toBe("Gray Dwarf (Duergar)");
    expect(race.data.system.identifier).toBe("gray-dwarf-duergar");
  });
});
