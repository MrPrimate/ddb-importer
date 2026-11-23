// The feature factory initializes the real activity/enricher dependency chain first.
import "../../../src/parser/features/CharacterFeatureFactory";
import DDBSpellActivity from "../../../src/parser/activities/DDBSpellActivity";
import type DDBSpell from "../../../src/parser/spells/DDBSpell";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

beforeAll(() => {
  installActivityConfigStubs();
});

/** Builds the attack activity of a synthetic spell with the given DDB attackType and range. */
function attackType(ddbAttackType: number | null, rangeValue: number): string | undefined {
  const definition = {
    name: "Test Spell",
    level: 0,
    description: "",
    modifiers: [],
    attackType: ddbAttackType,
    range: { origin: rangeValue > 0 ? "Ranged" : "Self", rangeValue },
    requiresAttackRoll: true,
  };
  const parent = {
    name: "Test Spell",
    originalName: "Test Spell",
    is2014: false,
    ddbDefinition: definition,
    spellData: { definition },
    data: {
      name: "Test Spell",
      type: "spell",
      effects: [],
      flags: {},
      system: { description: { value: "" }, activities: {} },
    },
  } as unknown as DDBSpell;
  const activity = new DDBSpellActivity({ type: "attack", name: "Attack", ddbParent: parent });
  activity.build({ generateAttack: true });
  return (activity.data as any).attack?.type?.value;
}

describe("spell attack type", () => {
  it("takes a ranged attack from DDB's attackType even when the range is Self", () => {
    expect(attackType(2, 0)).toBe("ranged");
  });

  it("takes a melee attack from DDB's attackType even when the spell has a range", () => {
    expect(attackType(1, 60)).toBe("melee");
  });

  it("falls back to the range when DDB sends no attackType", () => {
    expect(attackType(null, 60)).toBe("ranged");
    expect(attackType(null, 0)).toBe("melee");
  });
});
