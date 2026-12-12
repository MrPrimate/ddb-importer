import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, litWeaponEnchantment } from "./_ItemActivities";
import { durationPatch, selfEnchant, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Moon-Touched Sword (every sword record): in darkness the unsheathed blade sheds moonlight, bright
 * light in a 15-foot radius and dim light for 15 feet more. The official copy is a generic
 * enchantment with no light; the light is a self enchantment dnd5e removes on the next use
 * (renamed "Sheathe" while lit), its token light an effect rider on the wielder. The attack is
 * unchanged.
 */
export default class MoonTouchedSword extends DDBEnricherData {

  static ACTIVITY = "Moonlight";

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(MoonTouchedSword.ACTIVITY, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        activationCondition: "In darkness, while the blade is unsheathed",
        noeffect: false,
        data: {
          enchant: selfEnchant(),
          restrictions: weaponRestrictions({ allowMagical: true }),
          duration: durationPatch({ units: "spec", value: "", special: "Until the blade is sheathed or leaves darkness" }),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return litWeaponEnchantment({
      name: "Moon-Touched Sword: Moonlight",
      activity: MoonTouchedSword.ACTIVITY,
      endName: "Sheathe",
      changes: [],
      light: { bright: 15, dim: 30, color: "#cfe3ff" },
      description: "In darkness, the unsheathed blade sheds moonlight, creating bright light in a 15-foot radius and dim light for an additional 15 feet.",
    });
  }

}
