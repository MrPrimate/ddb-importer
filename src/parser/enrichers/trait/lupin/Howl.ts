import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class Howl extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetSelf: true,
      data: {
        save: activitySave({
          ability: ["wis"],
          calculation: "con",
        }),
        target: targetPatch({
          type: "enemy",
          count: "",
          choice: true,
          template: templatePatch({ contiguous: false, type: "radius", size: "15", units: "ft" }),
          prompt: false,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Howl",
        options: {
          expiry: "sourceStart",
          description: "Disadvantage on attack rolls and saving throws until the start of the howler's next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleDisadvantageChange("attack"),
          DDBEnricherData.ChangeHelper.ruleDisadvantageChange("save"),
        ],
      },
    ];
  }

}
