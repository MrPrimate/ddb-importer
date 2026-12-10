import DDBEnricherData from "../../data/DDBEnricherData";
import { activityRoll } from "../../data/ActivityShapes";

export default class TandemFootwork extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      data: {
        roll: activityRoll({ formula: `@scale.${this.classIdentifier("Bard")}.inspiration`, name: "Initiative bonus", visible: false }),
      },
    };
  }

}
