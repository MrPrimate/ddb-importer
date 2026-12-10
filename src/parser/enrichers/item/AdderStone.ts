import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Adder Stone (Grim Hollow Campaign Guide): the first time you would gain the Paralyzed condition
 * while carrying it, the stone shatters and the condition is removed: one use, no recovery.
 */
export default class AdderStone extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Shatter",
      activationType: "special",
      activationCondition: "The first time you would gain the Paralyzed condition while carrying the stone: the stone shatters and that condition is removed",
      overrideActivation: true,
      addItemConsume: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: { duration: instantDuration() },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
