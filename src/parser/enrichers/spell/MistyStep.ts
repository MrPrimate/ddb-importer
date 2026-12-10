import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange } from "../data/ActivityShapes";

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
        target: {
          override: true,
          prompt: false,
          affects: {
            count: "1",
            type: "self",
          },
          template: {},
        },
      },
    };
  }

}
