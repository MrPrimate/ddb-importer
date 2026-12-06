import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, weaponRange } from "./_ItemActivities";

/**
 * Weapon of Blasting (Faster, Purple Worm! Everybody Dies, Vol. 1), every weapon record: a creature
 * hit while you laugh maniacally makes a DC 15 Strength save or is pushed 15 feet away from you (the
 * push by hand). DDB's parse gave the save no trigger.
 */
export default class WeaponOfBlasting extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Blasting", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], formula: "15" },
        condition: "You hit a creature with this weapon while laughing maniacally. On a failed save, it is moved 15 feet away from you in a straight line",
        range: weaponRange(this),
        noeffect: true,
      }),
    ];
  }

}
