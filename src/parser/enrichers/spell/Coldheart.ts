import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, targetPatch } from "../data/ActivityShapes";

/**
 * A Beast or Humanoid that fails the Constitution save gains an Exhaustion level, and at the end of
 * its next turn it makes the slot-free Second Save for another. The level outlasts the spell, so the
 * effect has no timer. Reapplying an effect only refreshes it, so the second failure's level is
 * added by hand, as Second Save says.
 */
export default class Coldheart extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A Beast or Humanoid you can see",
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Second Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "At the end of the target's next turn; a failure adds one more Exhaustion level by hand, then the spell ends",
        }),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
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
        name: "Coldheart: Exhaustion",
        activityMatch: "Cast",
        statuses: ["Exhaustion:1"],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "A supernatural chill gives you one Exhaustion level, which the end of the spell does not remove.",
        },
      },
    ];
  }

}
