import DDBEnricherData from "../data/DDBEnricherData";

/** Northlands Ravens' Friend, the "Raven's Whispers" DDB action: used while taking the Study action, not an action of its own. */
export default class RavensWhispers extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You take the Study action: give its check Advantage",
    };
  }

}
