import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Cthulhu by Torchlight I Fought, I Lived, the "Defiant Strike" DDB action. DDB gives it an action
 * activation, but it is used on a hit; it keeps DDB's once per long rest use.
 */
export default class DefiantStrike extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You are Bloodied and hit with a spell or weapon attack; its damage roll is the maximum possible",
    };
  }

}
