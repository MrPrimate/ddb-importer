import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Lharvion Lens (Frontiers of Eberron: Quickstone): speaking its command word activates it for 1
 * minute, showing every shape a creature viewed through it has taken in the last 24 hours. It can't
 * be used again for 7 days, so the use is restored by hand. DDB's parse had no use.
 */
export default class LharvionLens extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Speak the Command Word",
      addItemConsume: true,
      activationCondition: "Reveals shapes taken by innate magic and Illusion or Transmutation spells, not mundane disguises",
      overrideActivation: true,
    };
  }

  override get override(): IDDBOverrideData {
    return { uses: limitedUses({ max: "1" }), retainUseSpent: true };
  }

}
