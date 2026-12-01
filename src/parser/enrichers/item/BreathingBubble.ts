import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";

/**
 * Breathing Bubble (Explorer's Guide to Wildemount): worn over the head, it holds 1 hour of
 * breathable air and regains it all at dawn. One use tracks the hour of air.
 */
export default class BreathingBubble extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Breathe",
      activationCondition: "While wearing the bubble over your head like a helmet",
      addItemConsume: true,
      targetSelf: true,
      rangeSelf: true,
    };
  }

  // itemUses keeps the spent count on a character's record across re-imports
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
