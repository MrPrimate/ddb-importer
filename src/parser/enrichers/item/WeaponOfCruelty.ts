import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, weaponRange } from "./_ItemActivities";

/**
 * Weapon of Cruelty (Faster, Purple Worm! Everybody Dies, Vol. 1), every weapon record: a creature
 * hit makes a DC 15 Wisdom save or has Disadvantage on its next attack roll, saving throw or ability
 * check. With AC5e the Insulted effect gives that Disadvantage once and removes itself; without it,
 * the effect is a reminder to remove by hand.
 */
export default class WeaponOfCruelty extends WeaponProperties {

  static INSULT = "Cruel Insult";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(WeaponOfCruelty.INSULT, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], formula: "15" },
        condition: "You hit a creature with this weapon and it screams a horrible insult at the target",
        range: weaponRange(this),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Insulted",
      activityMatch: WeaponOfCruelty.INSULT,
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "Disadvantage on your next attack roll, saving throw or ability check. Remove this effect after that roll.",
      },
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange("usesCount=1; 1; name=Insulted", 20, "flags.automated-conditions-5e.d20.disadvantage"),
      ],
    }];
  }

}
