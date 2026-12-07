import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { weaponStrike } from "./_ItemActivities";

/**
 * Ice Sickle (The Griffon's Saddlebag: Book One): a magic sickle whose first hit on each of your turns
 * deals an extra 1d6 Cold damage (Icy Strike, a separate attack in place of DDB's restricted one).
 */
export default class IceSickle extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      weaponStrike("Icy Strike", {
        parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "cold" })],
        condition: "The first target you hit with the sickle on each of your turns",
      }),
    ];
  }

}
