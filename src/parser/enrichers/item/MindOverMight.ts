import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Mind Over Might (Obojima: Tales from the Tall Grass): for 24 hours your Strength (Athletics) and
 * Dexterity (Acrobatics) checks use your Intelligence or Wisdom modifier, your choice, and you are
 * proficient in both. One effect per ability, as the choice: each sets both skills' ability and gives
 * the proficiency (DDB's effect had the proficiency only).
 */
export default class MindOverMight extends DDBEnricherData {

  static ABILITIES = [
    { id: "int", label: "Intelligence" },
    { id: "wis", label: "Wisdom" },
  ];

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      activationCondition: "Apply the effect for the ability you choose",
      data: {
        duration: activityDuration({ units: "hour", value: "24" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return MindOverMight.ABILITIES.map((ability) => ({
      name: `Mind Over Might (${ability.label})`,
      changes: [
        helper.overrideChange(ability.id, 20, "system.skills.ath.ability"),
        helper.overrideChange(ability.id, 20, "system.skills.acr.ability"),
        helper.upgradeChange("1", 20, "system.skills.ath.value"),
        helper.upgradeChange("1", 20, "system.skills.acr.value"),
      ],
      options: {
        transfer: false,
        durationSeconds: 86400,
        description: `Your Athletics and Acrobatics checks can use your ${ability.label} modifier (pick Strength or Dexterity in the roll dialog if it is higher), and you are proficient in both.`,
      },
    }));
  }

}
