import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, activityTarget, activityTemplate, feetRange } from "../data/ActivityShapes";

/**
 * Gluebomb (Tal'Dorei Campaign Setting Reborn): primed and thrown up to 30 feet as an action, it
 * explodes on impact: creatures within 20 feet make a DC 12 Dexterity save or are Restrained for 1
 * minute, escaping with a DC 12 Strength check as an action (DDB's Escape Check). A placed sphere,
 * spending one from the stack.
 */
export default class Gluebomb extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      primaryOnly: true,
      addItemConsume: true,
      data: {
        range: feetRange("30"),
        target: activityTarget({
          type: "creature",
          template: activityTemplate({ count: "1", type: "sphere", size: "20" }),
          prompt: true,
        }),
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true, trackingEffect: false };
  }

}
