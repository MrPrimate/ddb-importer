import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import {
  ACTOR_PROF_ATTACK_BONUS,
  itemActivity,
  itemFeature,
  itemProperty,
  offMidiHitPath,
  setItemCastDetails,
  weaponStrike,
} from "./_ItemActivities";
import { actionActivation, activityRange, attackPatch, damagePatch, instantDuration, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Thunderous Flail (The Griffon's Saddlebag: Book One): 3 charges, 1d3 back at dawn (DDB's). While it
 * has a charge, the first target you hit with it each turn takes an extra 1d6 Lightning (Thunderous
 * Strike, in place of DDB's Restriction attack; Thunderous Strike: Released Ball for the ball). Its ball
 * can be released for a proficient ranged attack, range 20/60, with Strength, 1d8 Bludgeoning (Release
 * the Ball), and pulled back up to 20 feet as a Bonus Action (Recall the Ball). A charge casts
 * thunderwave at save DC 15 (DDB's cast), or as a Bonus Action right after a melee attack
 * with it; with the ball detached it centers on the ball as a 10-foot Sphere.
 */
export default class ThunderousFlail extends WeaponProperties {

  static THUNDERWAVE = "Or as a Bonus Action immediately after a melee attack with the flail, toward its target. With the ball detached, the spell is a 10-foot-radius Sphere centered on the ball";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      weaponStrike("Thunderous Strike", {
        parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["lightning"] })],
        condition: "The first target you hit with the flail on each of your turns, while it has at least 1 charge",
        requireMagic: true,
      }),
      itemActivity("Release the Ball", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        noeffect: true,
        data: {
          attack: attackPatch({
            ability: "str",
            bonus: ACTOR_PROF_ATTACK_BONUS,
            type: "ranged",
            classification: "weapon",
          }),
          damage: damagePatch({
            includeBase: false,
            parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["bludgeoning"], bonus: "@mod" })],
          }),
        } as Partial<I5eActivity>,
      }, {
        generateAttack: true,
        generateDamage: true,
        activationOverride: actionActivation("Release the ball mid-swing (long range 60 feet)"),
        rangeOverride: activityRange({ units: "ft", value: "20", special: "Long range 60 feet" }),
        targetOverride: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          template: templatePatch(),
          override: true,
        }),
      }),
      offMidiHitPath(itemProperty("Thunderous Strike: Released Ball", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "Release the Ball hits the first target you hit with the flail on your turn, while it has at least 1 charge",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["lightning"] })],
        range: specialRange("The target hit"),
        noeffect: true,
        requireMagic: true,
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      })),
      offMidiHitPath(itemFeature("Recall the Ball", {
        activationType: "bonus",
        condition: "The ball is within 60 feet: pull it up to 20 feet toward you, bouncing harmlessly off anything in its path. It reattaches when it enters your space",
      })),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      Thunderwave: {
        dc: 15,
        activation: actionActivation(ThunderousFlail.THUNDERWAVE),
      },
    });
  }
}
