import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The bee's target has Disadvantage on Perception and Stealth checks and on Constitution saves to
 * keep Concentration, and can't benefit from Invisible (an immunity, so the condition is suppressed).
 */
export default class BuzzingBee extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get effects(): IDDBEffectHint[] {
    const disadvantage = DDBEnricherData.ChangeHelper.DISADVANTAGE;
    return [
      {
        name: "Buzzing Bee",
        activityMatch: "Cast",
        options: {
          durationSeconds: 60,
        },
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageSkillChange("prc"),
          DDBEnricherData.ChangeHelper.disadvantageSkillChange("ste"),
          DDBEnricherData.ChangeHelper.concentrationRollModeChange(disadvantage),
          DDBEnricherData.ChangeHelper.conditionImmunityChange("invisible"),
        ],
      },
    ];
  }

}
