import DDBEnricherData from "../data/DDBEnricherData";
import { DICTIONARY } from "../../../config/_module";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Merriment (Obojima: Tales from the Tall Grass): for 1 hour you are very drunk: Expertise in a skill
 * of your choice, and Disadvantage on every ability check that doesn't use that skill. One effect per
 * skill, as the choice: each gives that skill Expertise and a dnd5e check rule imposing Disadvantage
 * on checks made with any other skill or none.
 */
export default class Merriment extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      activationCondition: "Apply the effect for the skill you choose",
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return DICTIONARY.actor.skills.map((skill) => ({
      name: `Merriment (${skill.label})`,
      changes: [
        helper.upgradeChange("2", 20, `system.skills.${skill.name}.value`),
        helper.ruleDisadvantageChange("check", {
          conditions: { o: "NOT", v: { k: "roll.skill", o: "exact", v: skill.name } },
        }),
      ],
      options: {
        transfer: false,
        durationSeconds: 3600,
        description: `You have Expertise in ${skill.label}, and Disadvantage on every ability check that doesn't use it.`,
      },
    }));
  }

}
