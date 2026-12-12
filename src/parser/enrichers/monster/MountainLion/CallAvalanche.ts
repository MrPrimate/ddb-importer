import DDBEnricherData from "../../data/DDBEnricherData";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * Call Avalanche: DDB's "within a 15-footradius of a space it can see within 60 feet" hides the
 * area the parser reads, so the rockslide is a 15-foot sphere placed within the parsed 60-foot
 * range. Needing mountainous terrain is the activation condition.
 */
export default class CallAvalanche extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationCondition: "In mountainous terrain",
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
