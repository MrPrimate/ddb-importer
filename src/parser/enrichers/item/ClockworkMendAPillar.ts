import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, feetRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Clockwork Mend-A-Pillar (The Griffon's Saddlebag: Book Two): an action and its command phrase set
 * the caterpillar repairing a break or tear no larger than 1 foot across in more than one
 * dimension, 10 minutes per cubic foot (at least 1 minute); after 10 cubic feet it rests for 24
 * hours. It is an object (AC 10, 15 hit points, resistant to all damage); the 2d6 it regains from
 * mending is its own, not a heal for the user, so the parsed heal goes.
 */
export default class ClockworkMendAPillar extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Repair",
      activationType: "action",
      activationCondition: "Speak the command phrase with the caterpillar set on a broken or torn object or area (no larger than 1 foot across in more than one dimension): it repairs 1 cubic foot each 10 minutes (minimum 1 minute), and can't be used again for 24 hours after repairing 10 cubic feet. It restores no magic",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      data: {
        range: feetRange("5"),
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "minute", value: "10" }),
      },
    };
  }

}
