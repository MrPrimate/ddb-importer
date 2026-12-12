import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity } from "./_ItemActivities";
import { attackPatch, damagePatch, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Roaring Whip (The Griffon's Saddlebag: Book Two): when you take the Attack action, an attack with it
 * can reach a target up to 5 feet beyond your normal reach (Roaring Lash, 15 feet); a hit deals the
 * weapon's damage with a d6 as thunder instead of slashing. Hit or miss, it roars, audible to 100 feet.
 * DDB's restricted attack is replaced.
 */
export default class RoaringWhip extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Roaring Lash", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "action",
        activationCondition: "As part of the Attack action, against a target up to 5 feet outside your normal reach with the whip. Hit or miss, a lion's roar sounds out to 100 feet",
        data: {
          attack: attackPatch({ type: "melee", classification: "weapon" }),
          damage: damagePatch({ includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, bonus: "@mod", types: ["thunder"] })] }),
          range: feetRange("15"),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
        targetType: "creature",
        targetCount: "1",
      }, {
        generateAttack: true,
        generateDamage: true,
        generateRange: false,
      }),
    ];
  }

}
