import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemHeal, offMidiHitPath, weaponStrike } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Leeching Quarterstaff (The Griffon's Saddlebag: Book One): a +1 quarterstaff with 6 charges, 1d6 back
 * at dawn (DDB's). On a hit, a charge deals an extra 1d6 Necrotic damage (Siphon Life) and you regain
 * Hit Points equal to it (Leeched Vigor, the amount entered as the situational bonus). It has no effect
 * on Undead or Constructs.
 */
export default class LeechingQuarterstaff extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      weaponStrike("Siphon Life", {
        parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "necrotic" })],
        condition: "You hit a target that is not Undead or a Construct and expend 1 charge",
        charges: 1,
        requireMagic: true,
      }),
      offMidiHitPath(itemHeal("Leeched Vigor", DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"] }), {
        condition: "After Siphon Life: Hit Points equal to the Necrotic damage dealt, entered as the situational bonus",
        selfTarget: true,
        data: { duration: instantDuration() },
      })),
    ];
  }

}
