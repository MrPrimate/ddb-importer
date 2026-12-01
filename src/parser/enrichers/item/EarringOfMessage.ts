import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Earring of Message (Critical Role: Call of the Netherdeep): 5 charges, 1d4 + 1 back at dawn (DDB's
 * uses); while worn, an action and a charge cast message.
 */
export default class EarringOfMessage extends DDBEnricherData {

  static SPELL = "Message";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return shippedItemSpellNames(this).includes(EarringOfMessage.SPELL)
      ? []
      : [itemCast(EarringOfMessage.SPELL, { charges: 1 })];
  }

  /** A character import without DDB's limited use data parses no pool; the text gives 5 and 1d4 + 1. */
  override get override(): IDDBOverrideData {
    return itemUses(this, "5", [{ period: "dawn", type: "formula", formula: "1d4 + 1" }]);
  }

  /** The cast, built or shipped, spends a charge as an action while the earring is worn. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: EarringOfMessage.SPELL, charges: 1 }]);
    setItemCastDetails(this.data, {
      [EarringOfMessage.SPELL]: { activation: { type: "action", value: 1, condition: "While wearing the earring" } },
    });
  }

}
