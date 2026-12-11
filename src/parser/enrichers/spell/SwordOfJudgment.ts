import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, rangePatch } from "../data/ActivityShapes";

/**
 * The cast designates the 20-foot Sphere (DDB made the sword's save the cast). Whenever a creature in
 * it attacks or casts a spell, once per turn, the caster can make it take the slot-free Falling
 * Sword, a Dexterity save before the attack or spell, 4d8 Force (+1d8 per slot level above 5th),
 * half on a success.
 */
export default class SwordOfJudgment extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: { sort: 1 },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Falling Sword",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature in the Sphere attacks or casts a spell; once per turn, before the attack or spell",
        }),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["dex"], calculation: "spellcasting" }),
          generateDamage: true,
          onSave: "half",
          damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 8, type: "force", scalingMode: "whole", scalingNumber: 1 })],
          generateRange: true,
          rangeOverride: rangePatch({ units: "spec", special: "A creature in the Sphere", override: true }),
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

}
