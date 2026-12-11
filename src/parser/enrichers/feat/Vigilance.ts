import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Northlands Blessing of Heimdall, the "Vigilance" DDB action: reroll Initiative once per Long
 * Rest. DDB spends the feat's uses, which belong to Awareness of the Guardian, so it gets a use of
 * its own.
 */
export default class Vigilance extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You roll Initiative: reroll it and use the new result",
      noConsumeTargets: true,
      addActivityConsume: true,
      data: { uses: limitedUses({ max: "1", period: "lr" }) },
    };
  }

}
