import DDBEnricherData from "../data/DDBEnricherData";

/** Northlands Endurance Conditioning, the "Quick Recovery" DDB action: once per day, finishing a Short Rest removes 1 Exhaustion level. */
export default class QuickRecovery extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "shortRest",
      activationCondition: "Remove 1 Exhaustion level (a Long Rest removes 2)",
    };
  }

}
