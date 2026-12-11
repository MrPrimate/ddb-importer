import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave } from "../data/ActivityShapes";

/**
 * Cast is the ranged spell attack for 4d8 Piercing (+1d8 per slot level above 2nd); DDB put the
 * damage on its Strength save. A creature hit makes the slot-free Push Save (pushed 15 feet, 5 more
 * per slot level; Large or larger creatures have Advantage, by hand), and one pushed into an
 * obstacle is impaled: Restrained until the end of its next turn from the slot-free Impaled.
 */
export default class ArmCannon extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 4, denomination: 8, type: "piercing", scalingMode: "whole", scalingNumber: 1 }),
      ],
      data: { sort: 1 },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Push Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The attack hits; a failure pushes the target 15 feet away (5 more per slot level above 2nd), Large or larger targets have Advantage",
        }),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["str"], calculation: "spellcasting" }),
          generateDamage: false,
        },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Impaled",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The target was pushed into an obstacle",
        }),
        build: { generateDamage: false },
        overrides: { data: { sort: 3 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Arm Cannon: Impaled",
        activityMatch: "Impaled",
        statuses: ["Restrained"],
        options: {
          expiry: "targetEnd",
          description: "You are impaled by a bone and Restrained until the end of your next turn.",
        },
      },
    ];
  }

}
