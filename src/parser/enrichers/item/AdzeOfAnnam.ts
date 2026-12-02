import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Adze of Annam (Bigby Presents: Glory of the Giants), an artifact greataxe: +3 and an extra 3d12
 * force on a hit (DDB's); double damage to objects and its random properties stay in the
 * description. Divine Mattock casts move earth or fabricate as an action, one of them per dawn: the item's one
 * use, spent by either cast and kept spent across a re-import.
 */
export default class AdzeOfAnnam extends DDBEnricherData {

  static SPELLS = ["Move Earth", "Fabricate"];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return AdzeOfAnnam.SPELLS.filter((spell) => !shipped.includes(spell)).map((spell) => itemCast(spell, { charges: 1 }));
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, AdzeOfAnnam.SPELLS.map((spell) => ({ spell, charges: 1 })));
    // "As an action": fabricate's own casting time is 10 minutes
    setItemCastDetails(this.data, { Fabricate: { activation: { type: "action", value: 1, condition: "" } } });
  }

}
