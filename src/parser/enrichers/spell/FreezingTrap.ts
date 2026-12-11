import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The cast sets the invisible trap at a point (DDB made the triggered save the cast). The first
 * creature within 5 feet makes the slot-free Frost Burst Constitution save, ending the spell: a
 * failure is Restrained for 1 minute, until it takes any damage (DAE's isDamaged special duration
 * ends it under midi-qol).
 */
export default class FreezingTrap extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({
          type: "space",
          count: "1",
          choice: false,
          special: "A point on the ground",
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
        name: "Frost Burst",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The first time a creature comes within 5 feet of the trap; the spell then ends",
        }),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The triggering creature",
          template: templatePatch(),
          override: true,
        }),
        build: {
          generateSave: true,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
          generateDamage: false,
          generateRange: true,
          rangeOverride: rangePatch({ units: "spec", special: "Within 5 feet of the trap", override: true }),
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
        name: "Freezing Trap: Frozen",
        activityMatch: "Frost Burst",
        statuses: ["Restrained"],
        daeSpecialDurations: ["isDamaged"],
        options: {
          durationSeconds: 60,
          expiry: null,
          description: "You are frozen in place and Restrained for 1 minute. The condition ends if you take any damage.",
        },
      },
    ];
  }

}
