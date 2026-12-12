import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemProperty, itemUses, litWeaponEnchantment, weaponDamageBonus, weaponRange } from "./_ItemActivities";
import { durationPatch, enchantRestrictions, selfEnchant, specialRange } from "../data/ActivityShapes";

/**
 * Candleflame Bow (The Griffon's Saddlebag: Book Two), every bow and crossbow record and the root: a
 * bonus action and the command word light the weapon's candle (candlelight) until spoken again,
 * dropped or stowed; while lit its ranged hits deal an extra 2 fire (a damage rule on the self
 * enchantment). Once per dawn, rolling the same number on both d20s of a lit ranged attack with
 * Advantage or Disadvantage makes the ammunition explode: 4d6 fire instead of the attack's damage,
 * half if the attack total was below the target's AC.
 */
export default class CandleflameWeapon extends WeaponProperties {

  static LIGHT = "Light the Candle";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(CandleflameWeapon.LIGHT, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "bonus",
        activationCondition: "Speak the command word: the candle burns until you speak it again or drop or stow the weapon",
        data: {
          enchant: selfEnchant(),
          // dnd5e checks the restriction against the item itself; the root is DDB's ammunition
          restrictions: enchantRestrictions({ type: this.data.type === "weapon" ? "weapon" : "", allowMagical: true }),
          duration: durationPatch({ units: "spec", value: "", special: "Until you speak the command word again or drop or stow the weapon" }),
        },
      }),
      itemProperty("Conflagration", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["fire"] })],
        condition: "You roll the same number on both d20s of a ranged attack with Advantage or Disadvantage while the candle is lit: the ammunition is destroyed and deals this instead of the attack's damage, or half if the attack total was below the target's AC. It ignites unattended flammable objects within 5 feet of the target",
        // the root record is DDB's ammunition, with no range of its own
        range: this.recordName === "Candleflame Bow" ? specialRange("The target of the lit ranged attack") : weaponRange(this),
        charges: "1",
        noeffect: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return litWeaponEnchantment({
      name: "Candleflame: Lit",
      activity: CandleflameWeapon.LIGHT,
      endName: "Snuff the Candle",
      changes: [weaponDamageBonus(this, "2[fire]", [DDBEnricherData.ChangeHelper.RANGED_ATTACK_FILTER])],
      light: { bright: 5, dim: 10, color: "#ff9329", animation: "torch" },
      description: "The candle sheds candlelight, and the weapon deals an extra 2 fire damage to any target it hits with a ranged attack.",
    });
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]),
      func: ({ enricher }) => {
        // the root is DDB's ammunition, whose consumable stub carries no attunement field, so its
        // activities' requireMagic would never hide them
        if (enricher.data.type !== "weapon" && !foundry.utils.getProperty(enricher.data, "system.attunement")) {
          foundry.utils.setProperty(enricher.data, "system.attunement", "required");
        }
      },
    };
  }

}
