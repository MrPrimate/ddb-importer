import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Potion of Watchful Rest (Waterdeep: Dungeon of the Mad Mage): for 8 hours after you drink it,
 * magic can't put you to sleep and you can stay awake during a long rest and still gain its
 * benefits. The drink is on yourself (the parse read touch and a creature), and applies a marker
 * effect for the 8 hours; it does nothing for creatures that don't sleep.
 */
export default class PotionOfWatchfulRest extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: activityDuration({ units: "hour", value: "8" }) },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Watchful Rest",
      options: {
        transfer: false,
        description: "Magic can't put you to sleep, and you can remain awake during a long rest and still gain its benefits.",
      },
    }];
  }

}
