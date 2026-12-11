import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration, usesPatch } from "../data/ActivityShapes";

/**
 * Paper Bird (Waterdeep: Dragon Heist): each sheet folds into a bird carrying a message of fifty
 * words or fewer to the named creature on your plane, and is used up (a box holds 1d6 + 3 sheets,
 * so the stack spends one per use). The bird is not placed; its statistics are in the description.
 */
export default class PaperBird extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Send Message",
      activationType: "special",
      activationCondition: "Write a message of fifty words or fewer and speak the recipient's name",
      overrideActivation: true,
      noTemplate: true,
      rangeSelf: true,
      targetType: "self",
      data: { duration: specialDuration("Until it reaches the recipient") },
    };
  }

  override get override(): IDDBOverrideData {
    return { data: { system: { uses: usesPatch({ autoDestroy: true }) } } };
  }

}
