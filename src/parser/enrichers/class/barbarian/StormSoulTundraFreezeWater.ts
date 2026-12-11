import DDBEnricherData from "../../data/DDBEnricherData";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class StormSoulTundraFreezeWater extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "space",
          template: templatePatch({ contiguous: false, type: "cube", size: "5", units: "ft" }),
        }),
      },
    };
  }

}
