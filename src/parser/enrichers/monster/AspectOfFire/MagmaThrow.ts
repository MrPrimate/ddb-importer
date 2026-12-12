import DDBEnricherData from "../../data/DDBEnricherData";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * Magma Throw: "All creatures within 15 feet of the target location" is an area the parser does
 * not read, so the save covers a 15-foot sphere placed within the parsed 60-foot range.
 */
export default class MagmaThrow extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creature",
          count: "",
          template: templatePatch({ type: "sphere", size: "15", units: "ft" }),
        }),
      },
    };
  }

}
