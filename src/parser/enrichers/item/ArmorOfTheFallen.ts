import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses, setItemCastCharges } from "./_ItemActivities";

/**
 * Armor of the Fallen (The Book of Many Things), every armor record (the hint): while worn it casts
 * speak with dead or animate dead, one cast between them per dawn (the armor's use, set here: DDB's
 * records carry none). The casts are DDB's item spells or the ones read from the description. Dying
 * while attuned destroys it (text).
 */
export default class ArmorOfTheFallen extends DDBEnricherData {

  static SPELLS = ["Speak with Dead", "Animate Dead"];

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

  /** Either cast spends the armor's one use. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, ArmorOfTheFallen.SPELLS.map((spell) => ({ spell, charges: 1 })));
  }

}
