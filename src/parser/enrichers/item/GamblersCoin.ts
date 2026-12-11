import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityRoll, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Gambler's Coin (Valda's Spire of Secrets: Player Pack 2): 3 charges, all back at dawn. When you make
 * a D20 Test, a charge replaces the d20 with a coin flip (a d2: 2 is heads, treated as a 20 that is
 * not a Critical Hit and triggers nothing a 20 would; 1 is tails, treated as a 1).
 */
export default class GamblersCoin extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Flip the Coin",
      activationType: "special",
      activationCondition: "When you make a D20 Test: replace the d20 roll with a coin flip. Heads (2) counts as a 20, though not a Critical Hit and triggering nothing a 20 would; tails (1) counts as a 1",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      rangeSelf: true,
      targetType: "self",
      data: {
        roll: activityRoll({ formula: "1d2", name: "Coin Flip" }),
        duration: instantDuration(),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "recoverAll" }]);
  }

}
