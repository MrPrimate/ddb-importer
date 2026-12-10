import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemHeal, offMidiHitPath, weaponStrike } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Lance of the Hungering Dead (The Griffon's Saddlebag: Book One): the first time on each of your turns
 * you hit a living enemy with a melee attack using it, it takes an extra 1d12 Necrotic damage (Hungering
 * Strike) and you gain Temporary Hit Points equal to half that damage, rounded up (Drain Life, the
 * amount entered as the situational bonus).
 */
export default class LanceOfTheHungeringDead extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      weaponStrike("Hungering Strike", {
        parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 12, type: "necrotic" })],
        condition: "The first time on each of your turns you hit a living enemy with a melee attack roll using the lance",
        requireMagic: true,
      }),
      offMidiHitPath(itemHeal("Drain Life", DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["temphp"] }), {
        condition: "After Hungering Strike: Temporary Hit Points equal to half the Necrotic damage dealt (round up), entered as the situational bonus",
        selfTarget: true,
        data: { duration: instantDuration() },
      })),
    ];
  }

}
