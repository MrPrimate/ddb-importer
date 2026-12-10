import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll, instantDuration } from "../data/ActivityShapes";

/**
 * Clockwork Amulet: the official Forgo Roll, once per dawn when you make an attack roll while
 * wearing it, a fixed 10 in place of the d20 (a roll of "10" named "d20 Result"); the once per
 * dawn use comes from the text parse.
 */
export default class ClockworkAmulet extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Forgo Roll",
      activationType: "special",
      activationCondition: "When you make an attack roll while wearing the amulet",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
        roll: activityRoll({ formula: "10", name: "d20 Result", visible: false }),
      },
    };
  }

}
