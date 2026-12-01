import * as ClassEnrichers from "../../../src/parser/enrichers/class/_module";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

const { DestinedLeader, LeadershipDice, DemoralizationDice, InspiredWarrior, Warcry } = ClassEnrichers.Warlord;

beforeAll(() => {
  installActivityConfigStubs();
});

/** A level `level` Warlord of the given Presence, as DDB's character payload lists it. */
function warlord(level: number, subclass: string): Record<string, any> {
  return {
    classes: [{
      level,
      isStartingClass: true,
      definition: { id: 2937594, name: "Warlord", classFeatures: [] },
      subclassDefinition: { id: 1, name: subclass, classFeatures: [] },
      classFeatures: [],
    }],
  };
}

/**
 * The muncher parses each Presence through the level 20 mule, and the class compendium keeps one
 * shared copy of each base-class feature, so the mule's level, Charisma and Presence features must
 * not reach munched documents. The class audit replays the stubs as character imports and cannot
 * see this branch.
 */
describe("Warlord enrichers when munching", () => {
  const munch = (Enricher: any, subclass: string, extra: Record<string, any> = {}) => makeEnricherData(Enricher, {
    klass: "Warlord",
    subKlass: subclass,
    character: warlord(20, subclass),
    rawCharacter: { type: "character", system: { abilities: { cha: { value: 20 } } } },
    ddbParser: { isMuncher: true },
    ...extra,
  });

  it("keeps Destined Leader's own pool and the plain Leadership Dice formula", () => {
    const destined = munch(DestinedLeader, "Noble’s Presence") as any;
    expect(destined.folded).toBe(false);
    expect(destined.override.uses.max).toMatch(/^@scale\.[a-z-]+\.bonus-leadership-dice$/);
    const pool = munch(LeadershipDice, "Noble’s Presence") as any;
    expect(pool.maxFormula).toBe("@classes.warlord.levels");
  });

  it("starts the gained pools on their formulas, not the mule's numbers", () => {
    const demoralization = munch(DemoralizationDice, "Dreadlord’s Presence") as any;
    expect(demoralization.override.uses).toMatchObject({ max: "@classes.warlord.levels", spent: 20 });
    const inspired = munch(InspiredWarrior, "Paragon’s Presence") as any;
    expect(inspired.override.uses).toMatchObject({ max: "max(1, @abilities.cha.mod)", spent: 20 });
  });

  it("gives Warcry its base range", () => {
    const warcry = munch(Warcry, "Chieftain’s Presence", { isAction: true }) as any;
    expect(warcry.warcryRange).toBe(20);
  });
});

describe("Warlord enrichers on a character import", () => {
  it("folds Destined Leader into the Noble's Leadership Dice pool", () => {
    const destined = makeEnricherData(DestinedLeader, { klass: "Warlord", character: warlord(9, "Noble’s Presence") }) as any;
    expect(destined.folded).toBe(true);
    const pool = makeEnricherData(LeadershipDice, { klass: "Warlord", character: warlord(9, "Noble’s Presence") }) as any;
    expect(pool.maxFormula).toMatch(/^@classes\.warlord\.levels \+ @scale\.[a-z-]+\.bonus-leadership-dice$/);
  });

  it("starts the gained pools empty against numeric maxima, so the first gain shows one die", () => {
    const demoralization = makeEnricherData(DemoralizationDice, { klass: "Warlord", character: warlord(8, "Dreadlord’s Presence") }) as any;
    expect(demoralization.override.uses).toMatchObject({ max: "8", spent: 8 });
    const inspired = makeEnricherData(InspiredWarrior, {
      klass: "Warlord",
      character: warlord(11, "Paragon’s Presence"),
      rawCharacter: { type: "character", system: { abilities: { cha: { value: 16 } } } },
    }) as any;
    expect(inspired.override.uses).toMatchObject({ max: "3", spent: 3 });
  });
});
