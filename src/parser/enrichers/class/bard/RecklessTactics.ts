import DDBEnricherData from "../../data/DDBEnricherData";
import { activityRoll, descriptionPatch } from "../../data/ActivityShapes";

export default class RecklessTactics extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      activationType: "special",
      activationCondition: "You attack with a Heavy, Two-Handed, or Versatile melee weapon",
      addItemConsume: true,
      itemConsumeTargetName: "Bardic Inspiration",
      data: {
        description: descriptionPatch({
          chatFlavor: "Gain Advantage on the attack and add the rolled bonus to its damage; attacks against you have Advantage this round.",
        }),
        roll: activityRoll({ formula: `@scale.${this.subclassIdentifier("College of the Road")}.travelers-tricks + max(1, @abilities.wis.mod)`, name: "Bonus weapon damage", visible: false }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Reckless Tactics",
        // Traveler's Tricks merges each trick's links, so an unmatched effect reached every trick
        activityMatch: "Reckless Tactics",
        options: {
          expiry: "sourceStart",
          description: "Advantage on this attack; attack rolls against you have Advantage until the start of your next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleAdvantageChange("attack", {
            conditions: DDBEnricherData.ChangeHelper.MELEE_WEAPON_ATTACK_FILTER,
          }),
        ],
        // the incoming-attack half modifies other creatures' rolls, which only midi can do
        midiChanges: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "flags.midi-qol.grants.advantage.attack.all"),
        ],
      },
    ];
  }

}
