import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemUses, setItemCastCharges } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Wand of Restoration (Where Evil Lives): 6 charges regaining 1d4 + 2 at dawn (DDB's) that cast
 * lesser restoration (2 charges) or greater restoration (4); DDB ships no item spells, so the casts
 * are the ones read from the description, with a Cast utility per spell when the spell is not in the
 * compendium. Spending the last charge calls for a d20, and a 1 destroys the wand.
 */
export default class WandOfRestoration extends DDBEnricherData {

  static CASTS = [
    { spell: "Lesser Restoration", charges: 2 },
    { spell: "Greater Restoration", charges: 4 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...castFallbacks(WandOfRestoration.CASTS),
      lastChargeCheck(),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, WandOfRestoration.CASTS);
    dropCastFallbacks(this, WandOfRestoration.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import these are its only uses
    return itemUses(this, "6", [{ period: "dawn", type: "formula", formula: "1d4 + 2" }]);
  }

}
