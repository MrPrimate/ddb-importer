import DDBEnricherData from "../data/DDBEnricherData";
import { renameRestrictedAttacks } from "./_RestrictedAttacks";

/**
 * Shadowfang (World of Warcraft): +1 (DDB's). Transformed under the night sky it deals an extra 2d6
 * necrotic on a hit, so that attack keeps the weapon's damage.
 */
export default class Shadowfang extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { additionalDamageIncludeBase: true };
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => renameRestrictedAttacks(enricher.data, () => "Under the Night Sky"),
    };
  }

}
