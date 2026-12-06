import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemUses, weaponRange } from "./_ItemActivities";

/**
 * Claymore of the Great Badger (The Griffon's Saddlebag: Book Two), +1: 3 charges regaining all at
 * dawn. When you hit a Large or smaller creature with it, a charge pushes it 5 feet away from you.
 */
export default class ClaymoreOfTheGreatBadger extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Badger's Shove", {
        charges: "1",
        condition: "When you hit a Large or smaller creature with this weapon: push it 5 feet away from you",
        range: weaponRange(this),
        targetCreature: true,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "recoverAll" }]);
  }

}
