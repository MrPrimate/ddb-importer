import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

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
        range: { value: "30", units: "ft", special: "", override: true },
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "1", contiguous: false, type: "sphere", size: "20", width: "", height: "", units: "ft" },
        },
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true, trackingEffect: false };
  }

}
