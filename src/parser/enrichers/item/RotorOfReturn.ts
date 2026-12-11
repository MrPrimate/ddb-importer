import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, feetRange, limitedUses } from "../data/ActivityShapes";

/**
 * Rotor of Return (Acquisitions Incorporated, a component of the Orrery of the Wanderer): +1 to
 * Constitution saving throws (DDB's modifier) and perfect recall of the last 30 days. Borrow
 * Object and the Recall Code teleport (a Teleport activity) are each once per dawn, so each has
 * its own use and the item keeps none; setting the point of return is an action that spends
 * nothing. The parsed utility (an action lasting 30 days, read from the recall) is replaced.
 */
export default class RotorOfReturn extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Borrow Object", {
        period: "dawn",
        condition: "Name a mundane item worth 50 gp or less from the Player's Handbook's equipment; a generic one appears in your hand or at your feet",
        duration: activityDuration({ units: "minute", value: "10" }),
      }),
      itemFeature("Set the Point of Return", {
        activationType: "action",
        condition: "Lock your current location to the rotor",
      }),
      itemFeature("Recall", {
        type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
        activationType: "bonus",
        period: "dawn",
        range: feetRange("500"),
        condition: "Teleport to the rotor's point of return while within 500 feet of it",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: limitedUses({ max: "" }) };
  }

}
