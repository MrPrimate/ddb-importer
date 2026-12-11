import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * The enchanted drumstick (one more per slot level above 3rd) puts the willing creature that eats
 * it to sleep: Unconscious for 1 hour, woken early only by damage (DAE ends it on damage) or a
 * greater restoration or wish. Waking at the end of the hour restores all its Hit Points, which
 * the description says.
 */
export default class FoodComa extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "willing",
          count: "@item.level - 2",
          choice: false,
          special: "A creature that eats a whole enchanted drumstick",
          override: true,
        }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Food Coma: Asleep",
        statuses: ["Unconscious"],
        daeSpecialDurations: ["isDamaged"],
        options: {
          durationSeconds: 3600,
          expiry: null,
          description: "You are Unconscious for 1 hour and can be woken early only by taking damage or by a greater restoration or wish spell. If you sleep the whole hour you wake with all your Hit Points restored; woken early, the spell ends with no effect.",
        },
      },
    ];
  }

}
