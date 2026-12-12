import DDBEnricherData from "../data/DDBEnricherData";
import { activityTarget, activityTemplate, damagePatch, feetRange, instantDuration } from "../data/ActivityShapes";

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
        range: feetRange("60"),
        target: activityTarget({
          type: "creature",
          template: activityTemplate({ count: "1", type: "sphere", size: "20" }),
          prompt: true,
        }),
        duration: instantDuration(),
        damage: damagePatch({ onSave: "half" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true, trackingEffect: false };
  }

}
