import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange, targetPatch } from "../data/ActivityShapes";

export default class MistyStep extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      overrideActivation: true,
      data: {
        name: "Misty Step",
        range: feetRange("30"),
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
