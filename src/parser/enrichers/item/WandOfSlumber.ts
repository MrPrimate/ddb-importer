import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Wand of Slumber (Arcana Unleashed): DDB's 7 charges (1d6 + 1 back at dawn) and its Sleep and
 * Catnap casts, plus the d20 rolled after the last charge is spent (on a 1 the wand crumbles), as
 * the official wand.
 */
export default class WandOfSlumber extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [lastChargeCheck()];
  }

  // DDB's charges, kept spent across a re-import
  override get override(): IDDBOverrideData {
    return itemUses(this, "7", [{ period: "dawn", type: "formula", formula: "1d6 + 1" }]);
  }

}
