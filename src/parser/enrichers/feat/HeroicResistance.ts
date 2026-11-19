import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Boon of Magic Resistance, the "Heroic Resistance" DDB action: turn a failed saving
 * throw into a success, once per Short or Long Rest. DDB's action has no trigger.
 */
export default class HeroicResistance extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You fail a saving throw: you succeed instead",
    };
  }

}
