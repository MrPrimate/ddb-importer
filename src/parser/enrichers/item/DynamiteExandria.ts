import DDBEnricherData from "../data/DDBEnricherData";
import { activityTarget, activityTemplate, damagePatch, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Dynamite (Exandria) (Tal'Dorei Campaign Setting Reborn): lit and thrown up to 30 feet as an action,
 * it explodes at the start of your next turn: creatures and objects within 20 feet make a DC 12
 * Dexterity save, taking 6d6 fire, half on a success. A placed sphere, spending one from the stack.
 */
export default class DynamiteExandria extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      primaryOnly: true,
      addItemConsume: true,
      activationCondition: "It explodes at the start of your next turn",
      data: {
        range: feetRange("30"),
        target: activityTarget({
          type: "creatureOrObject",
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
