import DDBEnricherData from "../data/DDBEnricherData";
import { activityRange, specialDuration } from "../data/ActivityShapes";

/**
 * Rings of Shared Suffering (Wayfinder's Guide to Eberron): with the Mark of Sentinel, a bonus action
 * links you to the creature attuned to the other ring, at any range; it then takes only half of any
 * damage and you take the rest, until you (the one who formed it) end it as a bonus action or either
 * of you removes a ring.
 * The split is by hand (a resistance would neither pass the rest on nor stack with the creature's
 * own), so the link applies a marker saying how.
 */
export default class RingsOfSharedSuffering extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Link",
      activationType: "bonus",
      activationCondition: "Requires the Mark of Sentinel; you can end it as a bonus action, and it ends if either of you removes a ring",
      overrideActivation: true,
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: activityRange({ units: "any", special: "The creature attuned to the other ring" }),
        duration: specialDuration("Until you end it or either of you removes a ring"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Shared Suffering",
      options: {
        transfer: false,
        durationSeconds: null,
        description: "Whenever you take damage, you take only half of it and the creature wearing the other ring takes the rest.",
      },
    }];
  }

}
