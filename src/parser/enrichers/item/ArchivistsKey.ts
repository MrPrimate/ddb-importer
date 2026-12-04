import DDBEnricherData from "../data/DDBEnricherData";
import { freeActivityWhenCast, itemCastSpellName, itemUses, setItemCastCharges } from "./_ItemActivities";

/**
 * Archivist's Key (The Griffon's Saddlebag: Book Two): twisting the key conjures magnificent mansion
 * over 1 minute, with a library that doesn't count toward its space. After the spell ends it can't be
 * used for 24 hours: one use a day (dnd5e has no 24-hour period), spent by the cast, or by the
 * twist only when the item has no cast.
 */
export default class ArchivistsKey extends DDBEnricherData {

  /** DDB's 2014 printing, and the 2024 name a description-parsed cast can link to. */
  static SPELLS = ["Mordenkainen's Magnificent Mansion", "Magnificent Mansion"];

  override get activity(): IDDBActivityData {
    return {
      name: "Twist the Key",
      activationCondition: "A spectral door appears over 1 minute, duplicating magnificent mansion with a library; usable again 24 hours after the spell ends",
      overrideActivation: true,
      addItemConsume: true,
      primaryOnly: true,
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, ArchivistsKey.SPELLS.map((spell) => ({ spell, charges: 1 })));
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (activity.type !== "cast" || !ArchivistsKey.SPELLS.includes(itemCastSpellName(activity))) continue;
      // twisting the key is an action; the door then forms over a minute
      activity.activation = {
        type: "action",
        value: 1,
        condition: "The spectral door appears over 1 minute; a library is added that doesn't count toward the space",
        override: true,
      } as I5eActivity["activation"];
    }
    // the cast spends the charge; the utility then only describes it
    for (const spell of ArchivistsKey.SPELLS) freeActivityWhenCast(this.data, "Twist the Key", spell);
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "day", type: "recoverAll" }]);
  }

}
