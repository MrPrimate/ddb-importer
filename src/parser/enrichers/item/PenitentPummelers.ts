import DDBEnricherData from "../data/DDBEnricherData";
import { renameRestrictedAttacks } from "./_RestrictedAttacks";

/**
 * Penitent Pummelers (The Pugilist Class): DDB's +1. A hit against a Fiend or Undead deals an extra
 * 1d12 radiant, so that attack keeps the weapon's damage.
 */
export default class PenitentPummelers extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { additionalDamageIncludeBase: true };
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => renameRestrictedAttacks(enricher.data, () => "Against Fiends and Undead"),
    };
  }

}
