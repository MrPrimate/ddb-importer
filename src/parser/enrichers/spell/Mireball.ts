import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave } from "../data/ActivityShapes";

/**
 * Cast is DDB's Strength save (3d10 bludgeoning, half and no Prone on a success). The muddy area
 * lasts a minute: the first time a creature moves through it on its turn, unless at half speed, it
 * makes the slot-free Slick Mud Dexterity save or falls Prone. Prone has no timer of its own.
 */
export default class Mireball extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Slick Mud",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The first time a creature moves through the mud on its turn, unless it moves at half speed",
        }),
        build: {
          generateSave: true,
          saveOverride: activitySave({ ability: ["dex"], calculation: "spellcasting" }),
          generateDamage: false,
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Mireball: Prone",
        activitiesMatch: ["Cast", "Slick Mud"],
        statuses: ["Prone"],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "You are knocked Prone.",
        },
      },
    ];
  }

}
