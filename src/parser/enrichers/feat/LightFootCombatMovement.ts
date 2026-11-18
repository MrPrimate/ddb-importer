import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Obojima Light Foot, the "Light Foot: Combat Movement" DDB action: part of the Attack action,
 * giving up one attack to move up to half your speed. DDB costs it a whole action.
 */
export default class LightFootCombatMovement extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "When you take the Attack action, instead of one of your attacks",
      targetType: "self",
    };
  }

}
