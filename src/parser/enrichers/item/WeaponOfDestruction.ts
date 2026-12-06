import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemUses } from "./_ItemActivities";

/**
 * Weapon of Destruction (Faster, Purple Worm! Everybody Dies, Vol. 1), every weapon record: once per
 * Long Rest, uttering the word chosen at attunement, a hit deals triple damage. Destruction spends
 * DDB's long rest use; the tripling is by hand (dnd5e cannot multiply a hit's damage).
 */
export default class WeaponOfDestruction extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Destruction", {
        condition: "You hit with this weapon and utter the word or phrase chosen at attunement: the hit deals triple damage",
        charges: "1",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "lr", type: "recoverAll", formula: "" }]);
  }

}
