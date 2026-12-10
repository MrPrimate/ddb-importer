import { itemUses } from "./_ItemActivities";
import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Slip-Bane Bracelet (Northlands Worldbook): 1d4 + 2 claws, taken at the maximum of 6 (remove the
 * extra by hand). Break Fall, a Reaction, halves falling damage and crumbles a claw; the bracelet
 * crumbles to dust with the last one.
 */
export default class SlipBaneBracelet extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Break Fall",
      activationType: "reaction",
      activationCondition: "You take damage from falling: halve it. One of the claws crumbles, and the bracelet crumbles to dust once the last is gone",
      overrideActivation: true,
      addItemConsume: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: instantDuration() } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "6");
  }

}
