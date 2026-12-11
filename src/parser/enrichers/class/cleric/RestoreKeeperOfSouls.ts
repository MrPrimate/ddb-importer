import DDBEnricherData from "../../data/DDBEnricherData";
import { consumptionPatch, itemUsesTarget, spellSlotTarget } from "../../data/ActivityShapes";

export default class RestoreKeeperOfSouls extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      activationType: "none",
      data: {
        consumption: consumptionPatch({
          targets: [itemUsesTarget(-1), spellSlotTarget("6", "1", { scalingMode: "level" })],
          scaling: "4",
        }),
      },
    };
  }

}
