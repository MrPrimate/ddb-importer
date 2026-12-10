import DDBEnricherData from "../../data/DDBEnricherData";
import { activityRoll } from "../../data/ActivityShapes";

export default class UseMagicDeviceCharges extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Charges",
      data: {
        roll: activityRoll({ formula: "1d6", name: "Roll for expenditure check" }),
      },
    };
  }

}
