import DDBEnricherData from "../data/DDBEnricherData";

/** Northlands Wild Lore, the "Provider" DDB action: food and water for you and up to 3 others each day. DDB counts the 4 people as uses. */
export default class Provider extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationCondition: "Each day, find food and fresh water for yourself and up to 3 other people",
      noConsumeTargets: true,
    };
  }

}
