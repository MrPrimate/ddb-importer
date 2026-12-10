import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Faerie Crown (Grim Hollow Campaign Guide): 1d6 + 3 butterflies when first donned after attuning,
 * kept as item uses at the maximum of 9 (adjust after rolling). When you are hit by a melee attack, a
 * Reaction releases one: the attack misses you and destroys the butterfly. With none left the crown
 * crumbles to dust.
 */
export default class FaerieCrown extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Release Butterfly",
      activationType: "reaction",
      activationCondition: "When you are hit by a melee attack: the attack misses you and destroys the butterfly instead. Once all butterflies are destroyed, the crown withers and crumbles to dust",
      overrideActivation: true,
      addItemConsume: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: { duration: instantDuration() },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "9");
  }

}
