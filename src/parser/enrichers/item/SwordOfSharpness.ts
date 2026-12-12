import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, litWeaponEnchantment } from "./_ItemActivities";
import { durationPatch, selfEnchant, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Every weapon of sharpness (and Tearulai): hitting an object maximises the weapon's damage dice.
 * AC5e cannot tell an object from a creature, so its rule is a tick box in the damage dialog; the
 * macro activity works the maximum out for tables without AC5e. The 2014 swords' command word also
 * toggles a light (bright 10 feet, dim 10 more), which the 2024 weapons dropped.
 */
export default class SwordOfSharpness extends DDBEnricherData {

  static LIGHT = "Command Word Light";

  /** Whether the weapon's command word lights it: the 2014 printings. */
  get hasCommandLight(): boolean {
    return this.is2014;
  }

  /** The light's effect name, colour and text. */
  get commandLight(): { name: string; color?: string; description: string } {
    return {
      name: "Sharpness: Glow",
      description: "The blade sheds bright light in a 10-foot radius and dim light for an additional 10 feet.",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      DDBEnricherData.maximumDamageActivity({
        condition: "When you attack an object with this weapon and hit",
        parameters: { title: "Maximum Damage Against an Object", thisItem: true },
      }),
      ...(this.hasCommandLight
        ? [itemActivity(SwordOfSharpness.LIGHT, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
          activationCondition: "Speak the sword's command word",
          noeffect: false,
          data: {
            enchant: selfEnchant(),
            restrictions: weaponRestrictions({ allowMagical: true }),
            duration: durationPatch({ units: "spec", value: "", special: "Until you speak the command word again or sheathe the sword" }),
          },
        })]
        : []),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const light = this.commandLight;
    return [
      DDBEnricherData.maximumDamageEffect({
        name: "Sharpness: Objects",
        description: "Maximize the weapon's damage dice when you hit an object.",
        condition: DDBEnricherData.ChangeHelper.ac5eSelfItemCondition(),
        addTo: "base",
        optin: true,
      }),
      ...(this.hasCommandLight
        ? litWeaponEnchantment({
          name: light.name,
          activity: SwordOfSharpness.LIGHT,
          endName: "Put Out the Light",
          changes: [],
          light: { bright: 10, dim: 20, ...(light.color ? { color: light.color } : {}) },
          description: light.description,
        })
        : []),
    ];
  }

}
