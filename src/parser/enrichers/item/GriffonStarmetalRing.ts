import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRange, instantDuration } from "../data/ActivityShapes";

/**
 * Starmetal Ring (The Griffon's Saddlebag: Book One): an hour spent touching an object of no more than 25
 * pounds and at least half metal bonds it to the ring, one at a time (Bond an Object). While wearing it,
 * a Bonus Action on your turn pulls the bound object up to 20 feet toward you from within 40 feet, if it
 * isn't behind Total Cover (Pull the Bound Object, DDB's utility given one object in place of its
 * 40-foot radius).
 */
export default class GriffonStarmetalRing extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Pull the Bound Object",
      activationType: "bonus",
      activationCondition: "On your turn while wearing the ring: pull the bound object up to 20 feet toward you, bouncing harmlessly off anything in its path. Pulled into your space, you can catch it in a free hand; otherwise it falls at your feet",
      overrideActivation: true,
      noTemplate: true,
      overrideTarget: true,
      noConsumeTargets: true,
      data: {
        range: activityRange({ units: "ft", value: "40", special: "Not behind Total Cover" }),
        target: { override: true, affects: { count: "1", type: "object", choice: false, special: "The bound object" }, template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" } },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Bond an Object", {
        activationType: "hour",
        range: { value: "", units: "touch" },
        condition: "Touch an object weighing no more than 25 pounds that is at least 50 percent metal with the hand bearing the ring: it becomes the ring's one bound object",
      }),
    ];
  }

}
