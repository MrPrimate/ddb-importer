import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

export default class StandardBearer extends DDBEnricherData {

  override get activity(): IDDBActivityData {


    return {
      addItemConsume: true,
      activationType: "special",
      data: {
        target: targetPatch({
          type: "ally",
          count: "3",
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Bolstered Resolve",
        changes: [
          DDBEnricherData.ChangeHelper.conditionImmunityChange("frightened"),
          DDBEnricherData.ChangeHelper.conditionImmunityChange("charmed"),
        ],
        options: {
          durationSeconds: 60,
        },
      },
    ];
  }

}
