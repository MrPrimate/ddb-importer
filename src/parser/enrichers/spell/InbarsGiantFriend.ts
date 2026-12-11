import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * A failed Wisdom save improves the Giant's attitude toward the caster by one step, a reminder.
 * DDB charmed it: the attitude is not the Charmed condition (a Giant immune to that condition is
 * immune to the spell, which is text).
 */
export default class InbarsGiantFriend extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({ type: "creature", count: "1", choice: false, special: "A Giant", override: true }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

}
