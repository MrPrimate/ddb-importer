import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Steel (The Wild Beyond the Witchlight), a sentient +2 longsword (DDB's modifier): once per dawn,
 * revivify cast from the sword as an action, touching the target with it (DDB's item spell or the
 * one read from the description). The sentience is text.
 */
export default class Steel extends DDBEnricherData {

  static SPELL = "Revivify";

  /** A shipped spell clears the item's uses; the cast spends this daily use. */
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

  /** The cast spends the daily use. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: Steel.SPELL, charges: 1 }]);
    setItemCastDetails(this.data, {
      [Steel.SPELL]: { activation: actionActivation("Touch the target with the sword") },
    });
  }

}
