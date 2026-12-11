import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class SkeinWeaver extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "enemy",
      activationType: "special",
      activationCondition: "When you use your Plucking at Threads feature",
      rangeSelf: true,
      data: {
        save: activitySave({
          ability: ["cha"],
          calculation: "spellcasting",
        }),
        target: targetPatch({
          template: templatePatch({ type: "radius", size: "30", units: "ft" }),
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Skein Weaver: Fate's Disfavor",
        options: {
          durationSeconds: 60,
          description: "Disadvantage on attack rolls and saving throws for 1 minute. Repeat the saving throw at the end of each turn, ending the effect on a success.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleDisadvantageChange("attack"),
          DDBEnricherData.ChangeHelper.ruleDisadvantageChange("save"),
        ],
      },
    ];
  }

}
