import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { bonusActivation } from "../data/ActivityShapes";

/**
 * Summer's Dance (Tal'Dorei Campaign Setting Reborn): a +1 scimitar (DDB's) with 3 charges, regaining 1
 * at dawn (DDB's, kept spent across a re-import). While wielding it, 1 charge casts misty step as a
 * bonus action (DDB's item spell or the one read from the description).
 */
export default class SummersDance extends DDBEnricherData {

  static SPELL = "Misty Step";

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: SummersDance.SPELL, charges: 1 }]);
    setItemCastDetails(this.data, {
      [SummersDance.SPELL]: { activation: bonusActivation("While wielding the scimitar") },
    });
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1" }]);
  }
}
