/**
 * Pins for the Necromancer's Necromancy Spellbook (AU 2024): the Undead Familiar casts (normal
 * forms, and the Skeleton or Zombie forms) must be summons that spend a level 1 slot and must
 * route through the companion factory's Find Familiar summon data, creating the factory when
 * the parser has not built one. The audit harness shows the activity but has no monster packs,
 * so the summon data itself is not visible there.
 */
import NecromancySpellbook from "../../../src/parser/enrichers/class/wizard/NecromancySpellbook";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

beforeAll(() => {
  installActivityConfigStubs();
});

function necromancer(ddbParser: Record<string, any> = {}): NecromancySpellbook {
  return makeEnricherData(NecromancySpellbook, {
    name: "Necromancy Spellbook",
    character: {
      classes: [{ level: 3, definition: { name: "Wizard" }, subclassDefinition: { name: "Necromancer" } }],
    },
    ddbParser,
  });
}

describe("Necromancy Spellbook Undead Familiar cast", () => {
  it("keeps the parsed default activity and adds the two slot-consuming summons", () => {
    const enricher = necromancer();
    expect(enricher.type).toBeNull();
    const [cast, undeadForms, ...rest] = enricher.additionalActivities;
    expect(rest).toEqual([]);
    expect(cast.init).toEqual({ name: NecromancySpellbook.SUMMON_ACTIVITY_NAME, type: "summon" });
    // the name is the key companions/types/FindFamiliar.ts lists the Skeleton and Zombie under
    expect(undeadForms.init).toEqual({ name: "Cast Find Familiar (Skeleton or Zombie)", type: "summon" });
    for (const summon of [cast, undeadForms]) {
      expect(summon.overrides).toMatchObject({
        activationType: "hour",
        activationValue: 1,
        rangeType: "ft",
        rangeValue: 10,
        noTemplate: true,
        noConsumeTargets: true,
        addSpellSlotConsume: true,
        spellSlotConsumeTarget: "1",
        spellSlotConsumeValue: "1",
      });
    }
  });

  it("fills the summon from the companion factory's Find Familiar data", async () => {
    const addCRSummoning = vi.fn();
    const enricher = necromancer({ ddbCompanionFactory: { addCRSummoning }, createCompanionFactory: vi.fn() });
    const activity = { _id: "abc", type: "summon" } as any;
    await enricher.additionalActivities[0].overrides!.func!({ activity });
    expect(addCRSummoning).toHaveBeenCalledWith(activity);
    expect((enricher.ddbParser as any).createCompanionFactory).not.toHaveBeenCalled();
  });

  it("creates the companion factory when the feature parser has none", async () => {
    const addCRSummoning = vi.fn();
    const enricher = necromancer({
      createCompanionFactory() {
        (this as any).ddbCompanionFactory = { addCRSummoning };
      },
    });
    const activity = { _id: "abc", type: "summon" } as any;
    await enricher.additionalActivities[0].overrides!.func!({ activity });
    expect(addCRSummoning).toHaveBeenCalledWith(activity);
  });
});
