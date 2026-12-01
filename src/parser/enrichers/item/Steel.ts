import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Steel (The Wild Beyond the Witchlight), a sentient +2 longsword (DDB's modifier): once per dawn,
 * revivify cast from the sword as an action, touching the target with it. The sentience is text.
 */
export default class Steel extends DDBEnricherData {

  static SPELL = "Revivify";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return shippedItemSpellNames(this).includes(Steel.SPELL)
      ? []
      : [itemCast(Steel.SPELL, { charges: 1 })];
  }

  /** A shipped spell clears the item's uses; the cast spends this daily use. */
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

  /** The cast, built or shipped, spends the daily use. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: Steel.SPELL, charges: 1 }]);
    setItemCastDetails(this.data, {
      [Steel.SPELL]: { activation: { type: "action", value: 1, condition: "Touch the target with the sword" } },
    });
  }

}
