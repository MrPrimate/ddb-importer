import DDBEnricherData from "../../data/DDBEnricherData";
import { activityRoll, limitedUses } from "../../data/ActivityShapes";

export default class DivineIntervention extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    if (this.is2014) {
      return {
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        addItemConsume: true,
        data: {
          roll: activityRoll({ formula: "1d100", name: "Implore Aid", visible: false }),
        },
      };
    } else {
      return {
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        addItemConsume: true,
      };
    }
  }

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({
        max: "1",
        period: "lr",
      }),
      retainOriginalConsumption: true,
      retainUseSpent: true,
    };
  }

}
