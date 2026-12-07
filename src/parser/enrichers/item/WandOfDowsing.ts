import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemUses, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Wand of Dowsing (The Griffon's Saddlebag: Book Two): 3 charges, 1d3 back at dawn, an action and 1
 * charge to cast locate object, whose range is 10 miles when it looks for water; and the d20 rolled
 * after the last charge (on a 1 the wand bursts into harmless steam).
 */
export default class WandOfDowsing extends DDBEnricherData {

  static CASTS = [{ spell: "Locate Object", charges: 1 }];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...castFallbacks(WandOfDowsing.CASTS.map((cast) => ({ ...cast, condition: "While holding the wand; the range is 10 miles to detect water" }))),
      lastChargeCheck("After spending the last charge; on a 1, the wand bursts into a cloud of harmless steam: remove it manually"),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, WandOfDowsing.CASTS);
    setItemCastDetails(this.data, {
      "Locate Object": { activation: { type: "action", value: 1, condition: "While holding the wand; the range is 10 miles to detect water" } },
    });
    dropCastFallbacks(this, WandOfDowsing.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
