import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemUses, setItemCastCharges } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Wand of Silence (Lairs of Etharis, Grim Hollow Campaign Guide): 7 charges, 1d6 + 1 back at dawn
 * (DDB's, kept spent across a re-import), 1 charge to cast silence (save DC 15), the cast read from
 * the description, with a "Cast Silence" utility when the spell is missing from the compendium; and
 * the d20 rolled after the last charge, as the Wand of Slumber.
 */
export default class WandOfSilence extends DDBEnricherData {

  static CASTS = [{ spell: "Silence", charges: 1, dc: 15 }];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...castFallbacks(WandOfSilence.CASTS.map((cast) => ({ ...cast, condition: "While holding the wand" }))),
      lastChargeCheck(),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, WandOfSilence.CASTS);
    dropCastFallbacks(this, WandOfSilence.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "7", [{ period: "dawn", type: "formula", formula: "1d6 + 1" }]);
  }

}
