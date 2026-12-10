import DDBEnricherData from "../../data/DDBEnricherData";
import { activityRoll } from "../../data/ActivityShapes";

export default class PactBoonPactOfTheTalisman extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      data: {
        roll: activityRoll({ formula: "1d4", name: "Roll Ability Check Bonus", visible: false }),
      },
    };
  }

}
