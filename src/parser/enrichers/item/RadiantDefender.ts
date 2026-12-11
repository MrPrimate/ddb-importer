import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, offMidiHitPath, weaponStrike } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Radiant Defender (The Griffon's Saddlebag: Book One): a +1 maul. Taking the Dodge action while
 * wielding it gives +2 AC until the start of your next turn (Guarded Dodge). While you benefit from
 * Dodge, a creature within 5 feet missing you can be attacked with the maul as a Reaction, dealing an
 * extra 1d8 Radiant damage on a hit (Retaliating Strike, in place of DDB's Restriction attack); you then
 * lose the +2 AC until you Dodge again.
 */
export default class RadiantDefender extends WeaponProperties {

  static DODGE = "Guarded Dodge";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const strike = weaponStrike("Retaliating Strike", {
      parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "radiant" })],
      condition: "A creature within 5 feet of you misses you with an attack roll while you benefit from the Dodge action. Afterward remove Guarded Dodge until you Dodge again",
      requireMagic: true,
    });
    foundry.utils.setProperty(strike, "build.activationOverride.type", "reaction");
    return [
      offMidiHitPath(itemFeature(RadiantDefender.DODGE, {
        condition: "You take the Dodge action while wielding the guarded maul",
        duration: activityDuration({ units: "round", value: "1" }),
        effects: true,
      })),
      strike,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [{
      name: "Radiant Defender: Guarded Dodge",
      activityMatch: RadiantDefender.DODGE,
      changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("2", 20, "system.attributes.ac.bonus")],
      options: {
        transfer: false,
        durationSeconds: 6,
        expiry: "sourceStart",
        description: "+2 bonus to AC from the guarded maul until the start of your next turn. Lost once you make a Retaliating Strike.",
      },
    }];
  }

}
