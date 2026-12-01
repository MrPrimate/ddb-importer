import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Woodcutter's Axe (The Wild Beyond the Witchlight): a +1 greataxe (DDB's modifier) dealing an extra
 * 2d6 slashing to a plant or an unattended wooden object, DDB's "Restriction:" attack, which keeps
 * the weapon damage here as Sun Blade's and Ruinblade's do.
 */
export default class WoodcuttersAxe extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      additionalDamageIncludeBase: true,
    };
  }

}
