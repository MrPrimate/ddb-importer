import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Earring of Message (Critical Role: Call of the Netherdeep): 5 charges, 1d4 + 1 back at dawn (DDB's
 * uses); while worn, an action and a charge cast message (DDB's item spell or the one read from the
 * description).
 */
export default class EarringOfMessage extends DDBEnricherData {

  static SPELL = "Message";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  /** A character import without DDB's limited use data parses no pool; the text gives 5 and 1d4 + 1. */
  override get override(): IDDBOverrideData {
    return itemUses(this, "5", [{ period: "dawn", type: "formula", formula: "1d4 + 1" }]);
  }

  /** The cast spends a charge as an action while the earring is worn. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: EarringOfMessage.SPELL, charges: 1 }]);
    setItemCastDetails(this.data, {
      [EarringOfMessage.SPELL]: { activation: actionActivation("While wearing the earring") },
    });
  }

}
