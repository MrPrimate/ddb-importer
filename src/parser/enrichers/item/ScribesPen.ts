import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, activityRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Scribe's Pen (Wayfinder's Guide to Eberron / Eberron: Rising from the Last War): you write on any
 * surface, visible or invisible, and a creature with the Mark of Scribing can touch invisible writing
 * as an action to make it visible to all. The parsed utility aimed at a creature for 7 days (writing
 * on a creature fades then); it is a touch utility with that in its condition.
 */
export default class ScribesPen extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Write",
      activationType: "special",
      activationCondition: "Visible or invisible (always visible to the Mark of Scribing); on a creature that isn't a construct it fades after 7 days. With the Mark of Scribing, an action touching invisible writing makes it visible to all",
      overrideActivation: true,
      noTemplate: true,
      data: {
        range: activityRange({ units: "touch", value: "" }),
        target: targetPatch({
          type: "",
          count: "",
          choice: false,
          special: "Any surface",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "" }),
      },
    };
  }

}
