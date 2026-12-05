import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import {
  castFallbacks,
  dropCastFallbacks,
  itemActivity,
  itemCast,
  litWeaponEnchantment,
  noExtraAttackDamage,
  setItemCastDetails,
  shippedItemSpellNames,
  weaponDamageBonus,
} from "./_ItemActivities";

/**
 * Ignacious, the Sword of Burning Truth, a sentient Relic of Saint Vitruvio (Dungeons of
 * Drakkenheim): +3 (DDB's). A bonus action and its name set the blade ablaze, shedding bright light
 * in a 40-foot radius and dim light for 40 more, and adding 4d6 radiant to its hits until a bonus
 * action douses it or it is dropped or sheathed: a self enchantment whose damage rule replaces
 * DDB's restricted attack, and whose light rides on the wielder. When drawn it casts zone of truth
 * (save DC 20), keeping the concentration itself. Sentience and the relics' heal are left to the
 * description.
 */
export default class IgnaciousTheSwordOfBurningTruth extends WeaponProperties {

  // the relics' heal for a bearer of three is left to the description
  override get noDescriptionSpells(): boolean {
    return true;
  }

  static ABLAZE = "Ablaze";

  static SPELL = "Zone of Truth";

  static DRAWN = "When the sword is drawn; it maintains concentration so you don't have to, and the zone moves with the blade";

  override get activity(): IDDBActivityData {
    return { ...noExtraAttackDamage(), noeffect: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(IgnaciousTheSwordOfBurningTruth.ABLAZE, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "bonus",
        activationCondition: "Speak the sword's name; the flames last until you use a bonus action to douse the blade, or drop or sheathe the sword",
        data: {
          enchant: { self: true },
          restrictions: { type: "weapon", allowMagical: true },
          duration: { value: "", units: "spec", special: "Until you douse the blade, or drop or sheathe the sword" },
        },
      }),
      ...castFallbacks([{
        spell: IgnaciousTheSwordOfBurningTruth.SPELL,
        dc: 20,
        activationType: "special",
        condition: IgnaciousTheSwordOfBurningTruth.DRAWN,
      }]),
      ...(shippedItemSpellNames(this).includes(IgnaciousTheSwordOfBurningTruth.SPELL)
        ? []
        : [itemCast(IgnaciousTheSwordOfBurningTruth.SPELL, { dc: 20 })]),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      [IgnaciousTheSwordOfBurningTruth.SPELL]: {
        dc: 20,
        activation: { type: "special", value: null, condition: IgnaciousTheSwordOfBurningTruth.DRAWN },
        ignoreProperties: ["concentration"],
        // the zone moves with the blade, so it follows the wielder rather than being placed
        range: { value: "", units: "self" },
        target: {
          template: { type: "radius", size: "15", units: "ft", count: "", contiguous: false, width: "", height: "" },
          affects: { count: "", type: "creature", choice: false, special: "" },
          prompt: true,
        },
      },
    });
    dropCastFallbacks(this, [IgnaciousTheSwordOfBurningTruth.SPELL]);
  }

  override get effects(): IDDBEffectHint[] {
    return litWeaponEnchantment({
      name: "Ignacious: Ablaze",
      activity: IgnaciousTheSwordOfBurningTruth.ABLAZE,
      endName: "Douse the Blade",
      changes: [weaponDamageBonus(this, "4d6[radiant]")],
      light: { bright: 40, dim: 80, color: "#ffd27a", animation: "torch" },
      description: "Radiant flames erupt from the blade, shedding bright light in a 40-foot radius and dim light for an additional 40 feet. While ablaze, the sword deals an extra 4d6 radiant damage to any target it hits.",
    });
  }

}
