import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Battlebrew Maul (The Griffon's Saddlebag: Book One): a +1 maul (DDB's bonus) whose keg brews
 * liquor (text). On a natural 20 the target takes an extra 2d6 acid (Liquor Spray), and the next
 * Fire damage it takes within the minute deals an extra 2d6 fire (Liquor Ignites), in place of DDB's
 * restricted attack. The sprayed target carries a 1-minute marker effect.
 */
export default class BattlebrewMaul extends WeaponProperties {

  static SPRAY = "Liquor Spray";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const activities = [
      itemProperty(BattlebrewMaul.SPRAY, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, type: "acid" })],
        condition: "You roll a 20 on the d20 for an attack roll with the maul: the keg buckles and sprays the target with liquor",
        range: { value: null, units: "spec", special: "The creature you hit" },
        noeffect: false,
        data: { duration: activityDuration({ units: "minute", value: "1" }) },
      }),
      itemProperty("Liquor Ignites", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, type: "fire" })],
        condition: "The sprayed target next takes Fire damage within the minute: the liquor burns away",
        range: { value: null, units: "spec", special: "The sprayed creature" },
        data: { duration: instantDuration() },
      }),
    ];
    // neither follows every hit; midi would otherwise roll them on each one
    for (const activity of activities) {
      foundry.utils.setProperty(activity, "overrides.data.midiProperties", { otherActivityCompatible: false });
    }
    foundry.utils.setProperty(activities[0], "overrides.allowCritical", true);
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [{
      name: "Battlebrew Maul: Sprayed with Liquor",
      activityMatch: BattlebrewMaul.SPRAY,
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "The next time this creature takes Fire damage within the minute, it takes an extra 2d6 Fire damage as the liquor ignites.",
      },
    }];
  }

}
