import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch, templatePatch } from "../data/ActivityShapes";

export default class Passwall extends DDBEnricherData {

  // the opening is up to 5 feet wide and 20 feet deep
  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "space",
          template: templatePatch({ count: "1", contiguous: false, type: "line", size: "20", width: "5", units: "ft" }),
          override: true,
        }),
      },
    };
  }

}
