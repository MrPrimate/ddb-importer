import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses, rangePatch } from "../data/ActivityShapes";

export default class HealersKit extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      addItemConsume: true,
      activationType: "action",
      targetType: "creature",
      data: {
        range: rangePatch({ units: "touch" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      retainResourceConsumption: true,
      retainUseSpent: true,
      uses: limitedUses({
        max: "10",
        spent: null,
        autoDestroy: false,
      }),
    };
  }

}
