import DDBEnricherData from "../../data/DDBEnricherData";
import { activityDuration } from "../../data/ActivityShapes";

/**
 * Bone Armor (1/Day): a Bonus Action in the bone trader's lair summons armor for ten minutes,
 * giving Advantage on Wisdom saving throws and Charisma (Intimidation) checks. Dismissing it early
 * is by hand.
 */
export default class BoneArmor extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      activationCondition: "In its lair.",
      targetSelf: true,
      data: {
        duration: activityDuration({ value: "10", units: "minute" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Bone Armor",
        options: {
          durationSeconds: 600,
          description: "Advantage on Wisdom saving throws and Charisma (Intimidation) checks.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.advantageAbilitySaveChange("wis"),
          DDBEnricherData.ChangeHelper.advantageSkillChange("itm"),
        ],
      },
    ];
  }

}
