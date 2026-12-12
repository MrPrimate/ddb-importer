import DDBEnricherData from "../data/DDBEnricherData";
import { litWeaponEnchantment } from "./_ItemActivities";
import { equipmentRestrictions, selfEnchant, specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Suneater Featherfrond (Heliana's Guide to Monster Hunting: Part 2), a socketed augment: while
 * attuned, Sun Torch lights the featherfrond as a bonus action, bright light in 20 feet and dim light
 * for 20 more. It is a self-enchantment carrying a token light rider, renamed Snuff the Featherfrond
 * while lit, so a second use puts the light out. DDB's parse placed a 20-foot area.
 */
export default class SuneaterFeatherfrond extends DDBEnricherData {

  static TORCH = "Sun Torch";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: SuneaterFeatherfrond.TORCH,
      activationType: "bonus",
      activationCondition: "Light the featherfrond; use it again to snuff it out",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      // dnd5e derives the attunement gate from requireMagic on a required-attunement item
      requireMagic: true,
      data: {
        enchant: selfEnchant(),
        restrictions: equipmentRestrictions({ allowMagical: true }),
        duration: specialDuration("Until you snuff it out as a bonus action"),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return litWeaponEnchantment({
      name: "Suneater Featherfrond: Lit",
      activity: SuneaterFeatherfrond.TORCH,
      endName: "Snuff the Featherfrond",
      changes: [],
      light: { bright: 20, dim: 40, color: "#ffd27a", animation: "torch" },
      description: "The featherfrond sheds bright light in a 20-foot radius and dim light for an additional 20 feet.",
    });
  }

}
