import DDBEnricherData from "../data/DDBEnricherData";
import { litWeaponEnchantment } from "./_ItemActivities";
import { equipmentRestrictions, selfEnchant, specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Everbright Lantern (Wayfinder's Guide to Eberron / Eberron: Rising from the Last War): a bullseye
 * lantern whose dragonshard sheds a 120-foot cone (bright 60, dim 60 more) with no oil. Light is a
 * self enchantment dnd5e removes on the next use (renamed "Shutter the Lantern" while lit), whose
 * token light is a cone (53.13 degrees, as dnd5e's cone template) riding along as an effect on the bearer; the parse's 120-ft cone
 * template goes.
 */
export default class EverbrightLantern extends DDBEnricherData {

  static LIGHT = "Light";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: EverbrightLantern.LIGHT,
      activationType: "special",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      rangeSelf: true,
      targetType: "self",
      data: {
        enchant: selfEnchant(),
        restrictions: equipmentRestrictions({ allowMagical: true }),
        duration: specialDuration("Until you shutter it"),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return litWeaponEnchantment({
      name: "Everbright Lantern: Lit",
      activity: EverbrightLantern.LIGHT,
      endName: "Shutter the Lantern",
      changes: [],
      // a 5e cone, as wide as it is long (dnd5e's cone template angle)
      light: { bright: 60, dim: 120, color: "#f8e7b0", angle: 53.13 },
      description: "The lantern sheds bright light in a 60-foot cone and dim light for an additional 60 feet.",
    });
  }

}
