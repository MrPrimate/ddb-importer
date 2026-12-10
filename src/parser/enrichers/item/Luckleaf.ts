import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Luckleaf (The Griffon's Saddlebag: Book Two): 5 leaves, never regrowing. With it on you, spend any
 * number of leaves (no action) for a +1 bonus or -1 penalty to a roll per leaf, after seeing the
 * total but before the outcome, never past the die's own range: one leaf a use, scaling up to all 5,
 * rolling the size of the change. The last leaf leaves a nonmagical stem (the item is destroyed).
 */
export default class Luckleaf extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Expend Leaves",
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      activationType: "special",
      activationCondition: "After seeing the total of any roll you make, before the GM determines the outcome: +1 or -1 to the roll for each leaf spent, never beyond the highest or lowest number the die can roll",
      overrideActivation: true,
      addItemConsume: true,
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "5",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
        roll: { prompt: false, visible: true, formula: "@scaling", name: "Bonus or Penalty" },
      },
    };
  }

  override get override(): IDDBOverrideData {
    const uses = itemUses(this, "5");
    return { ...uses, uses: { ...uses.uses, autoDestroy: true } };
  }

}
