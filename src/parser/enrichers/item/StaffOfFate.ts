import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature } from "./_ItemActivities";

/**
 * Staff of Fate (Candlekeep Mysteries): a +3 quarterstaff (DDB's modifier) with 6 charges that never
 * recharge on their own. Altered Outcome: a bonus action and a charge give you or a creature you can
 * see a d4 to add to one ability check, attack roll, damage roll or saving throw before the start of
 * your next turn (a midi optional bonus, or an AC5e opt-in, each rolling the d4 when spent). Spending
 * the last charge rolls a d20: 9 or lower and the staff becomes a nonmagical quarterstaff that breaks
 * on its next damaging hit, 10 or higher and it regains 1d6 charges.
 */
export default class StaffOfFate extends DDBEnricherData {

  /** The quarterstaff attack; the parser read a turn from Altered Outcome's text. */
  override get activity(): IDDBActivityData {
    return {
      data: { duration: { value: "", units: "inst", special: "", override: true } },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Altered Outcome", {
        activationType: "bonus",
        condition: "Yourself or one other creature you can see; the die is lost if unused by the start of your next turn",
        charges: "1",
        targetCreature: true,
        duration: { value: "1", units: "round", special: "Until used or the start of your next turn" },
        effects: true,
      }),
      itemActivity("Last Charge", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "After expending the last charge: on 9 or lower the staff becomes a nonmagical quarterstaff that breaks the first time it hits and deals damage; on 10 or higher use Regain Charges",
        data: {
          roll: { formula: "1d20", prompt: false, visible: true, name: "Fate of the Staff" },
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }),
      itemActivity("Regain Charges", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "On 10 or higher on the last charge roll: the staff regains 1d6 expended charges",
        // a negative spend: dnd5e rolls the formula and gives the charges back, never more than are spent
        addItemConsume: true,
        itemConsumeValue: "-min(1d6, @item.uses.spent)",
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Altered Outcome",
        activityMatch: "Altered Outcome",
        // opted into on one roll; once spent, AC5e deletes the effect
        // no criticalStatic on damage: AC5e would roll the d4 apart, losing the weapon's magical property
        ac5eChanges: ["attack", "damage", "check", "save"].map((roll) =>
          DDBEnricherData.ChangeHelper.ac5eChange("bonus=1d4; once; optin; name=Altered Outcome", 20, `flags.automated-conditions-5e.${roll}.bonus`),
        ),
        options: {
          transfer: false,
          expiry: "sourceStart",
          description: "Roll a d4 and add it to one ability check, attack roll, damage roll or saving throw before the start of the staff wielder's next turn. Delete the effect once you use it.",
        },
        midiOptionalChanges: [
          {
            name: "alteredOutcome",
            data: {
              label: "Use Altered Outcome?",
              count: "1",
              "attack.all": "1d4",
              "damage.all": "1d4",
              "check.all": "1d4",
              "skill.all": "1d4",
              "save.all": "1d4",
            },
          },
        ],
      },
    ];
  }

}
