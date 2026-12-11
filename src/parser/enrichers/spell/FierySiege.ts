import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, bonusActivation, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The cast imbues a siege weapon (DDB made the extra damage the cast): each of its hits deals the
 * slot-free Extra Fire Damage, 1d10 Fire. Moving the imbuement to another siege weapon is the
 * slot-free Bonus Action Transfer.
 */
export default class FierySiege extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        sort: 1,
        range: rangePatch({ units: "touch", override: true }),
        target: targetPatch({ type: "object", count: "1", choice: false, special: "A siege weapon", override: true }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Extra Fire Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({ type: "special", value: 1, condition: "The imbued siege weapon hits" }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, type: "fire", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { allowCritical: true, data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Transfer",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: bonusActivation("Touch a different siege weapon"),
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "A different siege weapon",
          template: templatePatch(),
          override: true,
        }),
        build: { generateDamage: false, generateRange: true, rangeOverride: rangePatch({ units: "touch", override: true }) },
        overrides: { data: { sort: 3 } },
      }),
    ];
  }

}
