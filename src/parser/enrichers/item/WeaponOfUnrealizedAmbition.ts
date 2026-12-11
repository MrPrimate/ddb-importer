import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty, weaponRange } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Weapon of Unrealized Ambition (Faster, Purple Worm! Everybody Dies, Vol. 1), every weapon record:
 * once per Long Rest, a free action and the command word Awaken it for 1 hour (sentient, Intelligence
 * 8, Wisdom 7, Charisma 8, hearing and Darkvision 120 feet, described), and each hit deals 1 extra
 * fire, cold, radiant or lightning damage (the GM's choice). After the hour it is a nonmagical weapon
 * (by hand). DDB's "Restriction:" attack is rebuilt as Awakened Strike.
 */
export default class WeaponOfUnrealizedAmbition extends WeaponProperties {

  static AWAKEN = "Awaken";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(WeaponOfUnrealizedAmbition.AWAKEN, {
        condition: "A free action and the command word. When the hour ends, the weapon becomes a normal, nonmagical weapon",
        period: "lr",
        duration: activityDuration({ units: "hour", value: "1" }),
        effects: true,
      }),
      itemProperty("Awakened Strike", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ bonus: "1", types: ["fire", "cold", "radiant", "lightning"] })],
        condition: "Each hit while the weapon is Awakened (the GM chooses the damage type)",
        range: weaponRange(this),
        noeffect: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Awakened",
      activityMatch: WeaponOfUnrealizedAmbition.AWAKEN,
      options: {
        transfer: false,
        description: "The weapon is sentient (Neutral Good; Intelligence 8, Wisdom 7, Charisma 8; hearing and Darkvision 120 feet; speaks and reads your languages and communicates telepathically with you). Each hit deals 1 extra fire, cold, radiant or lightning damage (GM's choice).",
      },
    }];
  }

}
