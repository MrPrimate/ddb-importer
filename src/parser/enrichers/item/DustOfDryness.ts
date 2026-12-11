import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityActivation, activityConsumption, activityUsesTarget, itemUsesTarget, limitedUses, specialActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Dust of Dryness: a pinch absorbs a 15-foot cube of water; on a water elemental it forces a DC 13
 * Constitution save against 10d6 necrotic damage. The bag holds 1d6 + 4 pinches: 10 uses and a one-off roll that spends 1d6 - 1 of them.
 */
export default class DustOfDryness extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "10"),
      // the one-off pinch roll keeps its own spent use
      retainActivityUseSpent: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Determine Number of Pinches", type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
        build: {
          generateActivation: true,
          activationOverride: specialActivation("Once, when the bag is found"),
          generateUses: true,
          usesOverride: limitedUses({ max: "1" }),
          generateConsumption: true,
          consumptionOverride: activityConsumption({ targets: [activityUsesTarget(), itemUsesTarget("1d6 - 1")] }),
        },
        overrides: { noTemplate: true, targetType: "self" },
      },
      {
        init: {
          name: "Sprinkle over Water",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          generateUtility: true,
          generateConsumption: true,
          activationOverride: activityActivation({ type: "action" }),
          targetOverride: targetPatch({
            type: "object",
            count: "",
            choice: false,
            special: "",
            template: templatePatch({ count: "", type: "cube", size: "15", width: "", units: "ft" }),
          }),
        },
        overrides: {
          rangeSelf: true,
          addItemConsume: true,
        },
      },
    ];
  }

}
