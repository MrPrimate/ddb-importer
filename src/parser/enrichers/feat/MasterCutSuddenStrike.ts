import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Obojima Canden and Moon's Master Cut, the "Master Cut: Sudden Strike" DDB action: a reaction
 * right after rolling initiative to draw a weapon, move half your speed and make one melee attack
 * if you end within reach. The attack is made with the weapon itself.
 */
export default class MasterCutSuddenStrike extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationCondition: "Immediately after rolling initiative, before the first turn of combat",
      targetType: "self",
    };
  }

}
