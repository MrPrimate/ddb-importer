import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The cast lays out the feast; each creature of the caster's choice that eats heals with the slot-free
 * Feast (the Hit Dice, exhaustion and short rest benefits are applied by hand). The Constitution
 * save comes at the end of the duration, not on the cast, and a failure poisons for 1 hour.
 */
export default class CharnelBanquet extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      stopHealSpellActivity: true,
      noeffect: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Feast",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature of your choice eats of the carrion; it also recovers Hit Dice, removes exhaustion and gains a short rest's benefits",
        }),
        build: {
          generateHealing: true,
          noeffect: true,
          healingPart: DDBEnricherData.basicDamagePart({ number: 10, denomination: 6, types: ["healing"], scalingMode: "none", scalingNumber: null }),
        },
      }),
      slotFreeActivity({
        name: "End of the Feast",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "At the end of the duration, each creature that ate",
        }),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "",
          template: templatePatch(),
          override: true,
        }),
        build: {
          generateSave: true,
          generateDamage: false,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
        },
        overrides: {
          noTemplate: true,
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
        name: "Charnel Banquet: Poisoned",
        activityMatch: "End of the Feast",
        statuses: ["Poisoned"],
        options: {
          durationSeconds: 3600,
        },
      },
    ];
  }

}
