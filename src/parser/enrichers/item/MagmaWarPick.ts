import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import {
  noExtraAttackDamage,
  unrestrictedDamageFormulas,
  weaponDamageBonus,
  weaponDamageEnchantment,
  weaponStrike,
} from "./_ItemActivities";

/**
 * Magma War Pick (The Griffon's Saddlebag: Book One): a +1 war pick that, once attuned, deals an extra
 * 1d4 Fire damage on a hit (Molten Edge, an attunement-gated damage enchantment in place of DDB's part).
 * 3 charges, 1d3 back at dawn (DDB's): hitting a target made of metal or wearing metal armor, a charge
 * adds 2d8 Fire damage (Molten Strike).
 */
export default class MagmaWarPick extends WeaponProperties {

  override get activity(): IDDBActivityData {
    return { ...noExtraAttackDamage(), noeffect: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      weaponStrike("Molten Strike", {
        parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "fire" })],
        condition: "You hit a target made of metal or wearing metal armor and expend 1 charge",
        charges: 1,
        requireMagic: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    const dice = unrestrictedDamageFormulas(this);
    return [
      weaponDamageEnchantment(
        "Magma War Pick: Molten Edge",
        (dice.length > 0 ? dice : ["1d4[fire]"]).map((formula) => weaponDamageBonus(this, formula)),
        { description: "While you are attuned to it, the war pick deals an extra 1d4 Fire damage on a hit." },
      ),
    ];
  }

}
