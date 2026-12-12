import DDBEnricherData from "../../data/DDBEnricherData";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class AberrantGround extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Aberrant Ground",
      targetType: "self",
      activationType: "special",
      data: {
        target: targetPatch({
          template: templatePatch({ type: "radius", size: "10", units: "ft" }),
          override: true,
        }),
        behaviors: [
          DDBEnricherData.BehaviorHelper.difficultTerrain(),
        ],
      },
    };
  }

}
