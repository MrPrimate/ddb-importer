import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { attunedProficiencyChange, itemActivity, itemProperty, offMidiHitPath, weaponDamageEnchantment } from "./_ItemActivities";
import { attackPatch, bonusActivation, damagePatch, feetRange, instantDuration, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Spirit Pike (The Griffon's Saddlebag: Book One, attunement by a Cleric): a pike you are proficient with
 * while attuned (a self-enchantment setting the pike's own proficiency: DDB's custom proficiency text counts
 * for nothing). Casting
 * spiritual weapon while holding it can make the pike the spell's spectral weapon, hitting for 1d10 + your
 * spellcasting ability modifier Force damage (Spectral Pike, a spell attack; the spell's extra 1d8 per
 * slot level above 2 entered by hand). 4 charges, all back at dawn (DDB's): a charge on a hit with either
 * form deals an extra 1d8 Radiant damage (Radiant Charge). These replace DDB's Restriction attacks.
 */
export default class SpiritPike extends WeaponProperties {

  static SPECTRAL = "Spectral Pike";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      itemActivity(SpiritPike.SPECTRAL, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "bonus",
        activationCondition: "While the pike is spiritual weapon's spectral weapon: its attack. Add the spell's 1d8 Force per slot level above 2 as the situational bonus",
        requireMagic: true,
        data: {
          attack: attackPatch({ ability: "spellcasting", type: "melee", classification: "spell" }),
          damage: damagePatch({
            includeBase: false,
            parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, bonus: "@mod", types: ["force"] })],
          }),
          range: feetRange("5"),
        },
      }, {
        generateDamage: true,
        activationOverride: bonusActivation(),
        rangeOverride: feetRange("5"),
        targetOverride: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          template: templatePatch(),
          override: true,
        }),
      }),
      offMidiHitPath(itemProperty("Radiant Charge", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "You hit a target with an attack using the pike, physical or spectral",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["radiant"] })],
        range: specialRange("The creature hit"),
        charges: "1",
        noeffect: true,
        data: { duration: instantDuration() },
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      weaponDamageEnchantment("Spirit Pike: Proficiency", [attunedProficiencyChange()], {
        description: "While you are attuned to the pike, you are proficient with it.",
      }),
    ];
  }

}
