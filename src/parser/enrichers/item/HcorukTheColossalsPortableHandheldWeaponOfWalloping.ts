import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import {
  itemProperty,
  noExtraAttackDamage,
  offMidiHitPath,
  unrestrictedDamageFormulas,
  weaponDamageBonus,
  weaponDamageEnchantment,
  weaponStrike,
} from "./_ItemActivities";
import { specialRange } from "../data/ActivityShapes";

/**
 * Hcor'uk the Colossal's Portable Handheld Weapon of Walloping (The Griffon's Saddlebag: Book One): a
 * Heavy, Reach, Two-Handed flail (DDB's properties) that, once attuned, deals an extra 1d8 Bludgeoning
 * damage on a hit (Walloping, an attunement-gated damage enchantment in place of DDB's part), 2d8
 * against a structure (Wallop a Structure adds the second 1d8). Rolling a 20 on an attack roll with it
 * against a Huge or smaller creature forces a DC 16 Strength save or the target falls Prone (Knock
 * Prone).
 */
export default class HcorukTheColossalsPortableHandheldWeaponOfWalloping extends WeaponProperties {

  static PRONE = "Knock Prone";

  override get activity(): IDDBActivityData {
    return { ...noExtraAttackDamage(), noeffect: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      weaponStrike("Wallop a Structure", {
        // the Walloping enchantment's 1d8 rolls on this attack too, so it adds only the second die
        parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "bludgeoning" })],
        condition: "Attack a structure: the extra damage is 2d8 instead of 1d8",
        requireMagic: true,
      }),
      offMidiHitPath(itemProperty(HcorukTheColossalsPortableHandheldWeaponOfWalloping.PRONE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "You roll a 20 on the d20 for an attack roll with the flail against a Huge or smaller creature",
        save: { ability: ["str"], dc: "16" },
        range: specialRange("The creature hit"),
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    const dice = unrestrictedDamageFormulas(this);
    return [
      weaponDamageEnchantment(
        "Hcor'uk: Walloping",
        (dice.length > 0 ? dice : ["1d8[bludgeoning]"]).map((formula) => weaponDamageBonus(this, formula)),
        { description: "While you are attuned to it, the flail deals an extra 1d8 Bludgeoning damage on a hit." },
      ),
      {
        name: "Hcor'uk: Prone",
        activityMatch: HcorukTheColossalsPortableHandheldWeaponOfWalloping.PRONE,
        statuses: ["Prone"],
        options: { transfer: false, description: "Knocked Prone by the flail's boulder." },
      },
    ];
  }

}
