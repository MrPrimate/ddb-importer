import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { permanentDuration } from "../data/ActivityShapes";

/**
 * Eyes of the Beheld (The Griffon's Saddlebag: Book Two): a set of button eyes. An action fixes one to
 * a solid surface; within 5 feet of one, a bonus action and the command word open it to see through
 * another eye of the set on the same plane (a bonus action also changes which), both ways, one eye at
 * a time. Each eye has AC 10 and 5 hit points. Holding a new eye against one of the set for 1 minute
 * joins it to the set.
 */
export default class EyesOfTheBeheld extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Place an Eye",
      activationType: "action",
      activationCondition: "Press an eye firmly onto a solid surface, such as a wall, table or boot: it stays until destroyed (AC 10, 5 hit points)",
      overrideActivation: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: permanentDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Open an Eye", {
        activationType: "bonus",
        condition: "Within 5 feet of a placed eye, speak the command word: it opens, and peering through it you see through another eye of the set on the same plane, chosen the first time you peer (a bonus action changes it). The view works both ways, nothing passes through, and an eye closes when no longer looked through",
        range: { value: "5", units: "ft" },
        duration: { value: "", units: "spec", special: "While you look through it" },
      }),
      itemFeature("Join an Eye to the Set", {
        activationType: "minute",
        condition: "Hold another eye of the beheld against an eye of the set",
        range: { value: "", units: "touch" },
      }),
    ];
  }

}
