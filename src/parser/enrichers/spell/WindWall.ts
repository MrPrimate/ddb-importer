import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch, templatePatch } from "../data/ActivityShapes";

export default class WindWall extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      splitDamage: true,
      data: {
        target: targetPatch({
          template: templatePatch({ count: "5", contiguous: true, type: "wall", size: "10", width: "1", height: "15", units: "ft" }),
          override: true,
        }),
      },
    };
  }

}
