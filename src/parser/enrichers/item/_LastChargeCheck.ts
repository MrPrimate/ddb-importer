import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

/**
 * Spending the last charge prompts a separate roll without consuming another charge. The condition
 * defaults to the common "on a 1, it is destroyed".
 */
export function lastChargeCheck(condition = "After spending the last charge; on a 1, destroy the item manually"): IDDBAdditionalActivity {
  return itemActivity("Last Charge Check", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
    activationCondition: condition,
    data: {
      roll: { formula: "1d20", prompt: false, visible: true, name: "Destruction Check" },
      // without one the check would take the item's parsed duration
      duration: { value: "", units: "inst", special: "", override: true },
    },
  });
}
