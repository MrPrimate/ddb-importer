import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { weaponStrike } from "./_ItemActivities";

/**
 * Cactus Mace (The Griffon's Saddlebag: Book One): the first target hit on each of your turns takes an
 * extra 1d4 piercing damage (Needle Strike, in place of DDB's restricted attack).
 */
export default class CactusMace extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [weaponStrike("Needle Strike", {
      parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, type: "piercing" })],
      condition: "The first target you hit with the mace on each of your turns",
    })];
  }

}
