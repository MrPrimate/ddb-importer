import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Dragongleam: a spear holding 10 charges of the Daylight spell, cast with its command phrase. The
 * text gives no recharge, so the charges do not return. DDB's record gives no charges; the cast is
 * built only when DDB ships no Daylight item spell (the live payload has it, the captures do not).
 */
export default class Dragongleam extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (shippedItemSpellNames(this).includes("Daylight")) return [];
    return [itemCast("Daylight", { charges: 1 })];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "10");
  }

}
