import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave } from "../data/ActivityShapes";

const TARGET: I5eActivityTarget = { override: true, affects: { count: "1", type: "creature", choice: false, special: "A creature you can see" }, template: {} };

/**
 * DDB made the cast the save, halving the damage. Cast seals the target; when it next casts a spell
 * it makes the Charisma save (Seal Save): a failure wastes the spell, a success casts it but takes
 * 3d8 Force damage (1d8 more per slot level above 2nd, Successful Save Damage). Either way the spell
 * then ends.
 */
export default class SealSpellcasting extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: TARGET,
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Seal Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The sealed creature casts a spell; the spell then ends",
        }),
        target: TARGET,
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["cha"], calculation: "spellcasting" }),
          generateDamage: false,
        },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Successful Save Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The sealed creature succeeds on the save",
        }),
        target: TARGET,
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 8, type: "force", scalingMode: "whole", scalingNumber: 1 })],
        },
        overrides: { data: { sort: 3 } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Seal Spellcasting",
        activityMatch: "Cast",
        options: {
          description: "When you cast a spell, make a Charisma saving throw. On a failure, you spend the slot but the spell has no effect; on a success, you cast it but take 3d8 Force damage. The seal then ends.",
        },
      },
    ];
  }

}
