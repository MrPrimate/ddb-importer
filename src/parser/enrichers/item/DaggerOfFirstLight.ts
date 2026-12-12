import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { dropAutoChanges, itemActivity, itemFeature, litWeaponEnchantment } from "./_ItemActivities";
import { durationPatch, selfEnchant, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Dagger of First Light (The Griffon's Saddlebag: Book Two): Advantage on initiative while holding
 * it, and +15 feet of speed for the first round of combat when you're first in the initiative order
 * (DDB applies the speed all the time; it moves into First Light's effect). A bonus action and the
 * command word make the blade glow until spoken again: bright light 20 feet and dim 20 more, and
 * radiant damage instead of piercing (a self enchantment with a light rider).
 */
export default class DaggerOfFirstLight extends WeaponProperties {

  static GLOW = "Glow";
  static FIRST = "First Light";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(DaggerOfFirstLight.GLOW, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "bonus",
        activationCondition: "Speak the command word: the blade glows until you speak it again",
        data: {
          enchant: selfEnchant(),
          restrictions: weaponRestrictions({ allowMagical: true }),
          duration: durationPatch({ units: "spec", value: "", special: "Until you speak the command word again" }),
        },
      }),
      itemFeature(DaggerOfFirstLight.FIRST, {
        condition: "While holding the dagger, if you're first in the initiative order: your speed increases by 15 feet for the first round of combat",
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      ...litWeaponEnchantment({
        name: "Dagger of First Light: Glowing",
        activity: DaggerOfFirstLight.GLOW,
        endName: "Fade the Glow",
        changes: [helper.overrideChange("radiant", 30, "system.damage.base.types")],
        light: { bright: 20, dim: 40 },
        description: "The blade sheds bright light in a 20-foot radius and dim light for an additional 20 feet, and deals radiant damage instead of piercing.",
      }),
      {
        name: "Dagger of First Light: First Light",
        activityMatch: DaggerOfFirstLight.FIRST,
        changes: [helper.unsignedAddChange("15", 20, "system.attributes.movement.speeds.walk")],
        options: {
          transfer: false,
          durationSeconds: 6,
          description: "First in the initiative order: your speed is increased by 15 feet for the first round of combat.",
        },
      },
      {
        name: "Dagger of First Light: Initiative",
        changes: [helper.advantageInitiativeChange()],
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Advantage on initiative rolls while holding the dagger." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        dropAutoChanges(enricher.data, ["system.attributes.movement.speeds.walk"]);
      },
    };
  }

}
