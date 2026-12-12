import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { durationPatch, selfEnchant, specialActivation, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Winter's Dark Bite: a +1 greatsword (DDB's modifier) that works as a +3 greatsword against a
 * thessalhydra and a +4 one in the Upside Down. The situation is the player's call, so a self
 * enchantment offers either higher bonus as a profile; using the renamed activity again ends it.
 */
export default class WintersDarkBite extends DDBEnricherData {

  static ACTIVITY = "Situational Bonus";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(WintersDarkBite.ACTIVITY, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        data: {
          enchant: selfEnchant(),
          restrictions: weaponRestrictions({ allowMagical: true }),
          duration: durationPatch({ units: "spec", value: "", special: "While fighting a thessalhydra, or while in the Upside Down" }),
        },
      }, {
        activationOverride: specialActivation("Choose the bonus that applies; use it again to return to +1"),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      { bonus: "3", when: "Against a Thessalhydra", description: "Against a thessalhydra, the greatsword works as a +3 greatsword." },
      { bonus: "4", when: "In the Upside Down", description: "While in the Upside Down, the greatsword works as a +4 greatsword." },
    ].map(({ bonus, when, description }) => ({
      type: "enchant",
      name: `+${bonus} ${when}`,
      activityMatch: WintersDarkBite.ACTIVITY,
      magicalBonus: { makeMagical: true, bonus, nameAddition: `+${bonus}` },
      changes: [DDBEnricherData.ChangeHelper.overrideChange("End Situational Bonus", 20, "activities[enchant].name")],
      options: { transfer: false, durationSeconds: null, expiry: null, description },
    } as IDDBEffectHint));
  }

}
