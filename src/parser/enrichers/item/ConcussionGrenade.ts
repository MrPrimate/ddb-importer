import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Concussion Grenade (Quests from the Infinite Staircase): thrown up to 60 feet as an action, it fills a
 * 20-foot-radius sphere: a DC 15 Dexterity save, 6d6 force, half on a success. A placed sphere,
 * spending one from the stack.
 */
export default class ConcussionGrenade extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Throw",
      primaryOnly: true,
      addItemConsume: true,
      data: {
        range: { value: "60", units: "ft", special: "", override: true },
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "1", contiguous: false, type: "sphere", size: "20", width: "", height: "", units: "ft" },
        },
        duration: instantDuration(),
        damage: { onSave: "half" },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true, trackingEffect: false };
  }

}
