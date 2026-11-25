import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";

/**
 * A failed save incapacitates the target with a speed of 0 that its speed increases can't lift.
 * The caster keeps it going by whispering as an action each later turn, a slot-free utility; the
 * spell also ends if the target takes damage.
 */
export default class MaddeningWhispers extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: {
          override: true,
          prompt: false,
          affects: { count: "1", type: "creature", choice: false, special: "Can hear you" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Continue Whispering",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: { type: "action", value: 1, condition: "On each later turn, or the spell ends" },
        build: { noeffect: true },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Maddening Whispers",
        activityMatch: "Cast",
        statuses: ["Incapacitated"],
        options: {
          description: "Incapacitated, and your speed is 0 and can't be increased. The spell ends if you take damage or the caster stops whispering.",
        },
        // a multiplier, unlike a speed cap, also zeroes a flat speed bonus
        changes: [DDBEnricherData.ChangeHelper.movementMultiplierChange("0", 50)],
        daeSpecialDurations: ["isDamaged"],
      },
    ];
  }

}
