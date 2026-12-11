import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Wand of Enemy Detection: the 60-foot radius the detection covers.
 */
export default class WandOfEnemyDetection extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Detect Hostile Creature",
      addItemConsume: true,
      data: { target: targetPatch({ template: templatePatch({ count: "", type: "radius", size: "60", units: "ft" }) }) },
    };
  }

}
