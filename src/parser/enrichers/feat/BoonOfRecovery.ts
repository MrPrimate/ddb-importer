import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, activityConsumption, activityUsesTarget, limitedUses, rangePatch, targetPatch } from "../data/ActivityShapes";

/**
 * Last Stand spends the feat's once-per-Long-Rest use. Recover Vitality is a separate pool of ten
 * d10s, so it is the activity's own uses, spent one die per scaling step.
 */
export default class BoonOfRecovery extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Last Stand",
      activationType: "special",
      activationCondition: "You would be reduced to 0 Hit Points; you drop to 1 Hit Point instead",
      targetType: "self",
      rangeSelf: true,
      addItemConsume: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ customFormula: "1 + floor(@attributes.hp.max / 2)", types: ["healing"] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Recover Vitality", type: DDBEnricherData.ACTIVITY_TYPES.HEAL },
        build: {
          generateActivation: true,
          activationOverride: activityActivation({ type: "bonus" }),
          generateConsumption: true,
          consumptionOverride: activityConsumption({
            targets: [activityUsesTarget("1", { scalingMode: "amount", scalingFormula: "1" })],
            scaling: "@activity.uses.value",
          }),
          generateUses: true,
          usesOverride: limitedUses({ max: "10", period: "lr" }),
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["healing"], scalingMode: "whole", scalingFormula: "1" }),
          generateTarget: true,
          targetOverride: targetPatch({ type: "self" }),
          generateRange: true,
          rangeOverride: rangePatch({ units: "self" }),
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      uses: this._getUsesWithSpent({ type: "feat", name: "Last Stand", max: "1", period: "lr" }),
    };
  }

}
