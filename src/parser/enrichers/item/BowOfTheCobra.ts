import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, itemUses, noExtraAttackDamage, setItemCastCharges, weaponRange } from "./_ItemActivities";

/**
 * Bow of the Cobra (The Griffon's Saddlebag: Book Two), every bow and crossbow record: an arrow you
 * choose to coat in acid deals an extra 1d4 acid on a hit (its own damage roll; DDB adds it to every
 * hit) and a nonmagical one is destroyed. 4 charges, regaining 1d4 at dawn: when you take the
 * Attack action, a charge replaces one attack with acid arrow (the item's cast, at your bow
 * attack bonus by hand).
 */
export default class BowOfTheCobra extends WeaponProperties {

  static SPELL = "Melf's Acid Arrow";

  override get activity(): IDDBActivityData {
    return { ...noExtraAttackDamage(), noeffect: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Acid Coating", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["acid"] })],
        condition: "When you hit with an arrow you chose to coat in acid; hit or miss, a nonmagical coated arrow is destroyed",
        range: weaponRange(this),
        noeffect: true,
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: BowOfTheCobra.SPELL, charges: 1 }]);
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "4", [{ period: "dawn", type: "formula", formula: "1d4" }]);
  }

}
