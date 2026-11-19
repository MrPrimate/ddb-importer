import DDBEnricherData from "../data/DDBEnricherData";

/** Northlands Blessing of the Snow Queen, the "Shield of the North Wind" DDB action: its trigger. */
export default class ShieldOfTheNorthWind extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You fail a saving throw against a spell or effect that deals Cold damage: succeed instead",
    };
  }

}
