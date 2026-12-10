import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Aurum and Argentum (The Griffon's Saddlebag: Book One): a pair of daggers, +1 only while one is
 * held in each hand (DDB's bonus, kept). The Light property's extra attack can add the ability
 * modifier to its damage (text). Hitting the same target with both in one round deals an extra 1d4
 * piercing from the second (Paired Strike, in place of DDB's three restricted attacks), and the target
 * can't make Opportunity Attacks until the end of your turn.
 */
export default class AurumAndArgentum extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const strike = itemProperty("Paired Strike", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, type: "piercing" })],
      condition: "The second dagger hits a target the first hit this round: it can't make Opportunity Attacks until the end of your turn. The +1 applies only while you hold one dagger in each hand",
      range: { value: null, units: "spec", special: "The creature you hit" },
      data: { duration: instantDuration() },
    });
    // it follows only the second hit on one target; midi would otherwise roll it on every hit
    foundry.utils.setProperty(strike, "overrides.data.midiProperties", { otherActivityCompatible: false });
    foundry.utils.setProperty(strike, "overrides.allowCritical", true);
    return [strike];
  }

}
