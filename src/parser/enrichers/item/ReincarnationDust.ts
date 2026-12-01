import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Reincarnation Dust (Explorer's Guide to Wildemount): sprinkled on a dead humanoid (or a piece of
 * one), it returns a willing creature to life as if the reincarnate spell had been cast on the
 * remains. One cast spending the pouch, kept as a spent use.
 */
export default class ReincarnationDust extends DDBEnricherData {

  static SPELL = "Reincarnate";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (shippedItemSpellNames(this).includes(ReincarnationDust.SPELL)) return [];
    return [itemCast(ReincarnationDust.SPELL, { charges: 1 })];
  }

  // itemUses keeps the spent count on a character's record across re-imports
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", []);
  }

}
