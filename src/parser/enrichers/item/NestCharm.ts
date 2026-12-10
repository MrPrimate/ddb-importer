import DDBEnricherData from "../data/DDBEnricherData";
import { activityRange } from "../data/ActivityShapes";

/**
 * Nest Charm (Humblewood Campaign Setting): placed on the ground, its command word (an action)
 * unfolds a 30-foot-diameter platform lifted 50 feet on a magical tree for up to 8 hours, once per
 * dawn (DDB's). Speaking the word again dismisses it.
 */
export default class NestCharm extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Grow the Perch",
      activationType: "action",
      activationCondition: "Place the charm on the ground and speak its command word; speaking it again dismisses the perch",
      overrideActivation: true,
      data: {
        range: activityRange({ units: "touch", value: "" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      // the dawn use spent in Foundry survives a re-import
      retainUseSpent: true,
    };
  }

}
