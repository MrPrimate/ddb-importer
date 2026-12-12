import DDBEnricherData from "../../data/DDBEnricherData";
import { activityRoll, rangePatch } from "../../data/ActivityShapes";

export default class CuttingWords extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      targetType: "creature",
      data: {
        roll: activityRoll({ formula: `@scale.${this.classIdentifier("Bard")}.inspiration`, name: "Subtraction Roll", visible: false }),
        range: rangePatch({ value: 60, units: "ft" }),
      },
    };
  }

}
