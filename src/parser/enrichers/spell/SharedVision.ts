import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/** One willing familiar creature, plus one more per slot level above 2nd. */
export default class SharedVision extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creature",
          count: "@item.level - 1",
          choice: true,
          special: "Willing creatures familiar to you (one more per slot level above 2nd)",
          override: true,
        }),
      },
    };
  }

}
