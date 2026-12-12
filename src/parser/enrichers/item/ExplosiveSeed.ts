import DDBEnricherData from "../data/DDBEnricherData";
import { activityTarget, activityTemplate, damagePatch } from "../data/ActivityShapes";

/**
 * Explosive Seed (Explorer's Guide to Wildemount): thrown up to 30 feet as an action, it detonates on
 * impact, each creature within 5 feet of it making a DC 10 Dexterity save for 1d8 bludgeoning damage,
 * half on a success. The blast is a placed sphere, not an area around the thrower.
 */
export default class ExplosiveSeed extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      addItemConsume: true,
      data: {
        target: activityTarget({
          type: "creature",
          template: activityTemplate({ count: "1", type: "sphere", size: "5" }),
          prompt: true,
        }),
        damage: damagePatch({ onSave: "half" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true, trackingEffect: false };
  }

}
