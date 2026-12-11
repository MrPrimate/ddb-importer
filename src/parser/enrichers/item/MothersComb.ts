import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Mother's Comb (Northlands Sagas): holding it lets a creature ask the Loom of Fables one question in
 * its lifetime, the answer woven after 1d4 hours. The parsed utility targeted a creature for an hour.
 */
export default class MothersComb extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Ask the Loom",
      activationType: "special",
      activationCondition: "While holding the comb at the Loom of Fables, ask it a single question; a creature can ask only one question in its lifetime",
      overrideActivation: true,
      noConsumeTargets: true,
      rangeSelf: true,
      targetType: "self",
      data: {
        roll: activityRoll({ formula: "1d4", name: "Hours to Weave the Answer" }),
        duration: instantDuration(),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

}
