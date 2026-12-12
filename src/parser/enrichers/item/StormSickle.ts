import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { ACTOR_PROF_ATTACK_BONUS, itemActivity, weaponDamageBonus, weaponDamageEnchantment } from "./_ItemActivities";
import { actionActivation, activityRange, attackPatch, damagePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Storm Sickle (The Griffon's Saddlebag: Book One): a magic sickle that slashes blades of storming wind
 * through the air: a proficient ranged attack, range 20/60, with Strength, dealing 1d4 Slashing (Storm
 * Wind). Every attack with it, the sickle or the wind, deals an extra 1d4 Lightning on a hit (Sparking
 * Blade, a damage enchantment in place of DDB's two Restriction attacks).
 */
export default class StormSickle extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Storm Wind", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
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
            parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["slashing"], bonus: "@mod" })],
          }),
        } as Partial<I5eActivity>,
      }, {
        generateAttack: true,
        generateDamage: true,
        activationOverride: actionActivation("Slash the sickle through the air to send out a blade of storming wind (long range 60 feet)"),
        rangeOverride: activityRange({ units: "ft", value: "20", special: "Long range 60 feet" }),
        targetOverride: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          template: templatePatch(),
          override: true,
        }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      weaponDamageEnchantment(
        "Storm Sickle: Sparking Blade",
        [weaponDamageBonus(this, "1d4[lightning]")],
        { description: "Attacks with the sickle, or its storming wind, deal an extra 1d4 Lightning damage on a hit." },
      ),
    ];
  }

}
