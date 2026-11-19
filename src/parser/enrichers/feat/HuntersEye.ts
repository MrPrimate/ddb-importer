import DDBEnricherData from "../data/DDBEnricherData";

/** Northlands Blessing of Skadi, the "Hunter's Eye" DDB action: part of the Attack action, not an action of its own. */
export default class HuntersEye extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You make a ranged weapon attack with the Attack action: give it Advantage",
    };
  }

}
