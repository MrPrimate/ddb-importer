import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, itemUses, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Traveler's Pearl (Arcana Unleashed, and the "(DMAU)" play-along reprint): teleport once per dawn.
 * The official item's shape: one item use back at dawn, which the cast spends (DDB ships the cast on
 * a use of its own), and no parsed utility (on a character import it spends the same use). Built
 * when DDB ships none, with a "Cast Teleport" utility on the same use when the spell is missing from
 * the compendium.
 */
export default class TravelersPearl extends DDBEnricherData {

  static SPELL = "Teleport";

  // the parsed utility spends the same dawn use as the cast; the official pearl has only the cast
  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...castFallbacks([{ spell: TravelersPearl.SPELL, charges: 1 }]),
      ...(shippedItemSpellNames(this).includes(TravelersPearl.SPELL) ? [] : [itemCast(TravelersPearl.SPELL, { charges: 1 })]),
    ];
  }

  override async cleanup(): Promise<void> {
    dropCastFallbacks(this, [TravelersPearl.SPELL]);
    setItemCastCharges(this.data as { system?: { activities?: Record<string, I5eActivity> } }, [{ spell: TravelersPearl.SPELL, charges: 1 }]);
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
