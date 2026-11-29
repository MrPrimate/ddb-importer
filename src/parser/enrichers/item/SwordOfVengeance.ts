import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";

/**
 * Sword of Vengeance: a cursed +1 weapon; while it is on your person, taking damage from another
 * creature in combat calls for a DC 15 Wisdom save, and on a failure you must attack that creature
 * until one of you drops (text). The official item's "Call to Vengeance" save for each weapon; the
 * generic root, whose parse already leads with that save, gets none.
 */
export default class SwordOfVengeance extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    // the generic root is parsed as ammunition (DDB files it under no weapon type)
    if (this.data?.type !== "weapon") return [];
    return [
      itemProperty("Call to Vengeance", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], formula: "15" },
        selfTarget: true,
        condition: "When you take damage from another creature in combat while the weapon is on your person",
        noeffect: true,
      }),
    ];
  }

}
