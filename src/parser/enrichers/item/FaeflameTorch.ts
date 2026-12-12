import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature, litWeaponEnchantment, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, activityDuration, damagePatch, durationPatch, equipmentRestrictions, instantDuration, limitedUses, selfEnchant, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Faeflame Torch (The Griffon's Saddlebag: Book Two): a bonus action lights eerie blue flames, bright
 * light 20 feet and dim 20 more, until spoken again or stowed (a self enchantment with a light rider).
 * While lit, an action outlines illusions in its bright light for 1 minute (once per dawn), or sends
 * the flame up to 60 feet to burst as faerie fire (DC 15, no concentration, a 20-foot-radius sphere;
 * DDB's cast, once per dawn) that also deals 3d6 fire, half on a successful save: a damage roll beside
 * the cast, in place of DDB's 3d8 damage activity.
 */
export default class FaeflameTorch extends DDBEnricherData {

  static LIGHT = "Blue Flames";
  static ILLUSIONS = "Outline Illusions";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Faerie Fire: Fire Damage",
      activationType: "special",
      activationCondition: "With the faerie fire cast from the torch: each creature in the area takes the fire damage on a failed save, or half as much on a successful one",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      data: {
        damage: damagePatch({ parts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["fire"] })] }),
        range: specialRange("The creatures in the faerie fire's area"),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
        uses: limitedUses({ max: "" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(FaeflameTorch.LIGHT, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "bonus",
        activationCondition: "Speak the first command word: the flames burn until you speak it again or stow the torch, even under water",
        data: {
          enchant: selfEnchant(),
          restrictions: equipmentRestrictions({ allowMagical: true }),
          duration: durationPatch({ units: "spec", value: "", special: "Until you speak the command word again or stow the torch" }),
        },
      }),
      itemFeature(FaeflameTorch.ILLUSIONS, {
        activationType: "action",
        condition: "While holding the lit torch, speak the second command word: each illusion within the torch's bright light is outlined in blue, green or violet (your choice)",
        period: "dawn",
        duration: activityDuration({ units: "minute", value: "1" }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return litWeaponEnchantment({
      name: "Faeflame Torch: Lit",
      activity: FaeflameTorch.LIGHT,
      endName: "Extinguish the Flames",
      changes: [],
      light: { bright: 20, dim: 40, color: "#4f7dff", animation: "torch" },
      description: "Eerie blue flames shed bright light in a 20-foot radius and dim light for an additional 20 feet.",
    });
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Faerie Fire": {
        activation: actionActivation("While holding the lit torch, speak the third command word: the flame erupts at a point within 60 feet, and each creature that fails the save also takes 3d6 fire damage (half on a success; roll Faerie Fire: Fire Damage). End it early as a bonus action; the flame then returns to the torch"),
        duration: durationPatch({ units: "minute", value: "1", special: "", concentration: false }),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "sphere", size: "20", units: "ft" }),
        }) as Omit<I5eActivityTarget, "override">,
        ignoreProperties: ["concentration"],
      },
    });
  }

}
