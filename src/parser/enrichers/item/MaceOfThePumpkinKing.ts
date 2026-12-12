import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemProperty, litWeaponEnchantment, weaponDamageBonus } from "./_ItemActivities";
import { durationPatch, selfEnchant, specialDuration, specialRange, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Mace of the Pumpkin King (The Griffon's Saddlebag: Book Two): between dusk and dawn the pumpkin
 * lights itself (bright light 20 feet, dim 20 more), a self enchant toggled at dusk and dawn. While
 * lit, its hits deal an extra 1d4 fire (a damage rule on the enchantment, in place of DDB's
 * restricted attack), and rolling a 20 on an attack with it calls for a DC 13 Wisdom save: frightened
 * of you until the start of your next turn on a failure.
 */
export default class MaceOfThePumpkinKing extends WeaponProperties {

  static LIGHT = "Pumpkin Flame";

  static FRIGHT = "Frightful Flame";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(MaceOfThePumpkinKing.LIGHT, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "special",
        activationCondition: "The pumpkin lights itself at dusk: use this at dusk, and again at dawn when the flame goes out",
        data: {
          enchant: selfEnchant(),
          restrictions: weaponRestrictions({ allowMagical: true }),
          duration: durationPatch({ units: "spec", value: "", special: "Until dawn" }),
        },
      }),
      itemProperty(MaceOfThePumpkinKing.FRIGHT, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], dc: "13" },
        condition: "You roll a 20 on an attack roll with the mace while its flame is lit",
        range: specialRange("The target of the attack"),
        data: { duration: specialDuration("Until the start of your next turn") },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...litWeaponEnchantment({
        name: "Mace of the Pumpkin King: Lit",
        activity: MaceOfThePumpkinKing.LIGHT,
        endName: "Flame Goes Out",
        changes: [weaponDamageBonus(this, "1d4[fire]")],
        light: { bright: 20, dim: 40, color: "#ff9329", animation: "torch" },
        description: "The pumpkin is lit from within, shedding bright light in a 20-foot radius and dim light for an additional 20 feet. Targets hit by the mace take an extra 1d4 fire damage.",
      }),
      {
        name: "Mace of the Pumpkin King: Frightened",
        activityMatch: MaceOfThePumpkinKing.FRIGHT,
        statuses: ["Frightened"],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceStart",
          description: "Frightened of the mace's wielder until the start of the wielder's next turn.",
        },
      },
    ];
  }

}
