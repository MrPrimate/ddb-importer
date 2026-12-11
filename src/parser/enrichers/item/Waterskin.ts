import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses } from "../data/ActivityShapes";

export default class Waterskin extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      activationType: "special",
      addItemConsume: true,
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({
        max: "4",
        spent: null,
        autoDestroy: false,
      }),
    };
  }

}
