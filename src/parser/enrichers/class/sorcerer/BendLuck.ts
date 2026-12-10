import DDBEnricherData from "../../data/DDBEnricherData";
import { activityRoll } from "../../data/ActivityShapes";

export default class BendLuck extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Bend Luck Roll",
      data: {
        roll: activityRoll({ formula: "1d4", name: "Bend Luck Roll" }),
      },
    };
  }

}
