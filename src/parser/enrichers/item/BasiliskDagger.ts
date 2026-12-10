import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Basilisk Dagger (The Griffon's Saddlebag: Book One): an extra 1d4 poison on every hit (DDB's
 * damage on the attack, kept), and on a natural 20 against a Large or smaller creature a DC 15
 * Constitution save (Petrifying Strike) or Restrained until the end of your next turn.
 */
export default class BasiliskDagger extends WeaponProperties {

  static STRIKE = "Petrifying Strike";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const strike = itemProperty(BasiliskDagger.STRIKE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      save: { ability: ["con"], formula: "15" },
      condition: "You roll a 20 on the d20 for an attack roll with the dagger against a Large or smaller creature",
      range: { value: null, units: "spec", special: "The creature you hit" },
      noeffect: false,
      data: { duration: specialDuration("Until the end of your next turn") },
    });
    // it follows only a natural 20; midi would otherwise roll it on every hit
    foundry.utils.setProperty(strike, "overrides.data.midiProperties", { otherActivityCompatible: false });
    return [strike];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [{
      name: "Basilisk Dagger: Restrained",
      activityMatch: BasiliskDagger.STRIKE,
      statuses: ["Restrained"],
      options: {
        transfer: false,
        expiry: "sourceEnd",
        description: "Restrained until the end of the dagger wielder's next turn.",
      },
    }];
  }

}
