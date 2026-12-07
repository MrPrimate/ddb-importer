import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { weaponStrike } from "./_ItemActivities";

/**
 * Tether Tearer (The Griffon's Saddlebag: Book One), the axe and its battleaxe, greataxe and handaxe
 * records: a hit against a creature with the Incorporeal Movement trait deals an extra 1d6 Force and it
 * can't use that trait until the end of its next turn (Tethering Strike, in place of DDB's Restriction
 * attack, with a Bound marker).
 */
export default class TetherTearer extends WeaponProperties {

  static STRIKE = "Tethering Strike";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const strike = weaponStrike(TetherTearer.STRIKE, {
      parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["force"] })],
      condition: "An attack against a creature that has the Incorporeal Movement trait",
    });
    foundry.utils.setProperty(strike, "build.noeffect", false);
    foundry.utils.setProperty(strike, "overrides.noeffect", false);
    return [strike];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [{
      name: "Tether Tearer: Bound",
      activityMatch: TetherTearer.STRIKE,
      options: {
        transfer: false,
        durationSeconds: 12,
        expiry: "targetEnd",
        description: "Can't benefit from the Incorporeal Movement trait until the end of its next turn.",
      },
    }];
  }

}
