import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, rangePatch, targetPatch } from "../data/ActivityShapes";

/**
 * The cast wards a portal for 10 minutes (DDB made the guardian's save the cast). A creature trying
 * to pass through makes the slot-free Eldritch Guardian Wisdom save, 4d6 Psychic (+1d6 per slot
 * level above 2nd), half on a success.
 */
export default class ProtectThreshold extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        sort: 1,
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "A doorway, window or other portal",
          override: true,
        }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Eldritch Guardian",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature attempts to pass through the warded portal",
        }),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["wis"], calculation: "spellcasting" }),
          generateDamage: true,
          onSave: "half",
          damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, type: "psychic", scalingMode: "whole", scalingNumber: 1 })],
          // the guardian strikes at the portal, wherever the caster is
          generateRange: true,
          rangeOverride: rangePatch({ units: "spec", special: "The warded portal", override: true }),
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

}
