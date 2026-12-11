import DDBEnricherData from "../../data/DDBEnricherData";
import { feetRange, targetPatch } from "../../data/ActivityShapes";

export default class IndomitableTeleport extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "When you succeed on a save using Indomitable",
      overrideActivation: true,
      data: {
        range: feetRange("60"),
        target: targetPatch({
          type: "self",
          count: "1",
          prompt: false,
          override: true,
        }),
      },
    };
  }

}
