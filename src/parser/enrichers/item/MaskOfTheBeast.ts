import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Mask of the Beast (Tomb of Annihilation): 3 charges, all back at dawn; while worn, 1 charge casts
 * animal friendship. The cast replaces the description utility; it is built when DDB ships no item
 * spell, and DDB's own cast is given the charge in cleanup.
 */
export default class MaskOfTheBeast extends DDBEnricherData {

  static SPELL = "Animal Friendship";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (shippedItemSpellNames(this).includes(MaskOfTheBeast.SPELL)) return [];
    return [itemCast(MaskOfTheBeast.SPELL, { charges: 1 })];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "recoverAll" }]);
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, [{ spell: MaskOfTheBeast.SPELL, charges: 1 }]);
    setItemCastDetails(data, {
      [MaskOfTheBeast.SPELL]: { activation: { type: "action", value: 1, condition: "While wearing the mask" } },
    });
  }

}
