import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave } from "../data/ActivityShapes";

/**
 * A failed Charisma save frightens the target of the caster for the 10 minutes. It repeats the save
 * each time it takes damage (a slot-free activity); a success ends the effect, removed by hand.
 */
export default class DarkDementing extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Repeat Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Each time the frightened target takes damage; a success ends the effect",
        }),
        build: {
          noeffect: true,
          generateSave: true,
          generateDamage: false,
          saveOverride: activitySave({ ability: ["cha"], calculation: "spellcasting" }),
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Dark Dementing: Frightened",
        activityMatch: "Cast",
        statuses: ["Frightened"],
        options: {
          durationSeconds: 600,
          description: "Frightened of the caster. You won't willingly enter or attack into a space that isn't brightly lit, and in dim light or darkness you must move toward bright light or create it. Repeat the saving throw each time you take damage, ending the effect on a success.",
        },
      },
    ];
  }

}
