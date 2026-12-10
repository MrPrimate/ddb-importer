import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * The portal lasts 1 hour, plus 2 hours for each slot level above 3rd, so the cast's duration reads
 * the slot level.
 */
export default class ShadowTrove extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        duration: activityDuration({ units: "hour", value: "1 + (2 * (@item.level - 3))", concentration: false }),
      },
    };
  }

}
