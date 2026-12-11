import DDBEnricherData from "../data/DDBEnricherData";
import { activityRange, instantDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Fargab (Dragonlance: Shadow of the Dragon Queen), a reusable radio: while wearing it, an action sends
 * a message of twenty-five words or less to whoever wears the matched fargab within 18 miles. The
 * parse gave it a single use spent per message.
 */
export default class Fargab extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Send Message",
      activationType: "action",
      activationCondition: "While wearing it: twenty-five words or less to the creature wearing the matched fargab, heard up to 10 feet from its speakers (static if no one wears it)",
      noConsumeTargets: true,
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: activityRange({ units: "mi", value: "18" }),
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { uses: limitedUses({ max: "" }) };
  }

}
