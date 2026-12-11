import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch, templatePatch } from "../data/ActivityShapes";

export default class WallOfSand extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Place Wall",
      data: {
        target: targetPatch({
          template: templatePatch({ type: "wall", size: "30", width: "10", height: "10", units: "ft" }),
          override: true,
        }),
      },
    };
  }

}
