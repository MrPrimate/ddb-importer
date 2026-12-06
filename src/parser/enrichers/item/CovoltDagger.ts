import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, weaponRange } from "./_ItemActivities";

/**
 * Covolt Dagger (The Griffon's Saddlebag: Book Two): on a critical hit the target takes an extra 1d8
 * lightning and can't take reactions until the start of its next turn (its own damage roll with the
 * effect, which DDB leaves out).
 */
export default class CovoltDagger extends WeaponProperties {

  static CRIT = "Covolt Surge";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(CovoltDagger.CRIT, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["lightning"] })],
        condition: "When you score a critical hit with this weapon: roll this as a critical hit",
        range: weaponRange(this),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Covolt Dagger: Shocked",
        activityMatch: CovoltDagger.CRIT,
        midiChanges: [DDBEnricherData.ChangeHelper.midiNoReactionsChange()],
        options: { transfer: false, durationSeconds: 6, expiry: "targetStart", description: "Can't take reactions until the start of its next turn." },
      },
    ];
  }

}
