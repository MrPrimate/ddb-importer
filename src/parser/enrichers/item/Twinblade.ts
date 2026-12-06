import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemFeature, itemProperty } from "./_ItemActivities";

/**
 * Twinblade (Heliana's Guide to Monster Hunting: Part 1): Whirl, a Bonus Action wielding it in two
 * hands, is a DC 10 Dexterity check (adding your Proficiency Bonus if proficient with the weapon).
 * Success gives +1 AC until the start of your next turn, +2 on 15 or higher; failure deals slashing
 * damage equal to your Proficiency Bonus to you.
 */
export default class Twinblade extends DDBEnricherData {

  static WHIRL = "Whirl: 10 to 14";

  static WHIRL_HIGH = "Whirl: 15 or Higher";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const whirl = itemCheck("Whirl", {
      ability: "dex",
      dc: "10",
      activationType: "bonus",
      self: true,
      condition: "Wielding the twinblade in two hands",
    });
    // the check adds the Proficiency Bonus for a wielder proficient with the weapon
    foundry.utils.setProperty(whirl, "build.checkOverride.bonus", "@item.prof.flat");
    return [
      whirl,
      itemFeature(Twinblade.WHIRL, { condition: "The Whirl check succeeds with 10 to 14", effects: true }),
      itemFeature(Twinblade.WHIRL_HIGH, { condition: "The Whirl check is 15 or higher", effects: true }),
      itemProperty("Whirl: Failure", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ bonus: "@prof", types: ["slashing"] })],
        condition: "The Whirl check fails",
        selfTarget: true,
        noeffect: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const whirl = (activity: string, bonus: string): IDDBEffectHint => ({
      name: `Whirl (+${bonus} AC)`,
      activityMatch: activity,
      options: { transfer: false, durationSeconds: 6, expiry: "turnStart", description: `+${bonus} AC until the start of your next turn.` },
      changes: [DDBEnricherData.ChangeHelper.signedAddChange(bonus, 20, "system.attributes.ac.bonus")],
    });
    return [whirl(Twinblade.WHIRL, "1"), whirl(Twinblade.WHIRL_HIGH, "2")];
  }

}
