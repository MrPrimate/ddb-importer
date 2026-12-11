import DDBEnricherData from "../../data/DDBEnricherData";
import { targetPatch } from "../../data/ActivityShapes";

export default class StormSoulTundraFreezeWater extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "space",
          template: { contiguous: false, type: "cube", size: "5", units: "ft" },
        }),
      },
    };
  }

}
