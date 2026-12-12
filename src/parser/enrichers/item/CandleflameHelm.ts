import DDBEnricherData from "../data/DDBEnricherData";
import { litWeaponEnchantment } from "./_ItemActivities";
import { equipmentRestrictions, selfEnchant, specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Candleflame Helm (The Griffon's Saddlebag: Book Two): a bonus action creates a tiny flame above
 * your head shedding bright light 15 feet and dim 15 more, until extinguished (a bonus action), the
 * helm is removed or you are incapacitated: a self enchantment with a light rider. An action
 * resizes it by 5 feet each way, from 10 to 30 feet each, which is the rider's light changed by hand.
 */
export default class CandleflameHelm extends DDBEnricherData {

  static LIGHT = "Create the Flame";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: CandleflameHelm.LIGHT,
      activationType: "bonus",
      activationCondition: "Mentally create a tiny flame above your head; it lasts until you extinguish it (bonus action), remove the helm or are incapacitated. An action grows or shrinks its bright and dim light by 5 feet each, between 10 and 30 feet each (by hand)",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      rangeSelf: true,
      targetType: "self",
      data: {
        enchant: selfEnchant(),
        restrictions: equipmentRestrictions({ allowMagical: true }),
        duration: specialDuration("Until you extinguish it, remove the helm or are incapacitated"),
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
      name: "Candleflame Helm: Lit",
      activity: CandleflameHelm.LIGHT,
      endName: "Extinguish the Flame",
      changes: [],
      light: { bright: 15, dim: 30, color: "#ff9329", animation: "torch" },
      description: "A tiny flame above your head sheds bright light in a 15-foot radius and dim light for an additional 15 feet.",
    });
  }

}
