import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Olisuba Leaf (Explorer's Guide to Wildemount): a dose of the tea drunk during a long rest reduces
 * exhaustion by 2 instead of 1 at the end of that rest. dnd5e's long rest removes one level on its
 * own, so the drink is a long rest activity that names the extra level for the user to remove.
 */
export default class OlisubaLeaf extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "longRest",
      activationCondition: "Drink a dose during a long rest: at its end your exhaustion level is reduced by 2 instead of 1 (remove the second level by hand)",
      targetSelf: true,
      rangeSelf: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

}
