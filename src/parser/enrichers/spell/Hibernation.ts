import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave } from "../data/ActivityShapes";

/**
 * The touch heals 1d6 and puts the creature into the healing sleep (Unconscious, 10 minutes per hit
 * point regained, within the hour), so the cast is a heal applying the sleep. DDB made it a save;
 * the Constitution save is for an unwilling target, at the touch and at the end of each of its
 * turns, as a slot-free activity. A 3rd-level or higher slot touches one willing creature per slot
 * level.
 */
export default class Hibernation extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["healing"], scalingMode: "none", scalingNumber: null }),
        target: {
          override: true,
          prompt: true,
          // 1 creature at 2nd level, then one per slot level: floor(2 / level) is 1 only at 2nd
          affects: { count: "max(@item.level, 3) - (2 * floor(2 / @item.level))", type: "creature", choice: false, special: "Not undead or immune to being charmed" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Unwilling Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "An unwilling target, at the touch and at the end of each of its turns; a success ends the spell on it",
        }),
        build: {
          noeffect: true,
          generateSave: true,
          generateDamage: false,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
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
        name: "Hibernation",
        activityMatch: "Cast",
        statuses: ["Unconscious"],
        daeSpecialDurations: ["isDamaged"],
        options: {
          durationSeconds: 3600,
          description: "Asleep for 10 minutes per hit point regained, up to the spell's hour. You wake if you take damage or someone uses an action to shake or slap you awake.",
        },
      },
    ];
  }

}
