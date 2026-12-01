import DDBEnricherData from "../data/DDBEnricherData";
import GenericLightSource from "./GenericLightSource";

/**
 * Lantern of Tracking (Icewind Dale: Rime of the Frostmaiden; one record per creature type, and the
 * unmunched root): a hooded lantern that burns 6 hours on a pint of oil, shedding bright light in a
 * 30-foot radius and dim light for 30 feet more. Its flame turning green near the chosen creature
 * type stays in the description.
 */
export default class LanternOfTracking extends GenericLightSource {

  // the light is the user's own, so the card offers its effect to them without a target
  override get activity(): IDDBActivityData {
    return {
      ...super.activity,
      targetType: "self",
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Lantern of Tracking: Light",
        activityMatch: "Light",
        options: { transfer: false },
        tokenChanges: [
          helper.upgradeChange(30, 20, "token.light.bright"),
          helper.upgradeChange(60, 20, "token.light.dim"),
          helper.overrideChange("#f8c377", 20, "token.light.color"),
          helper.overrideChange("0.4", 20, "token.light.alpha"),
          helper.overrideChange("torch", 20, "token.light.animation.type"),
          helper.overrideChange("2", 20, "token.light.animation.speed"),
          helper.overrideChange("2", 20, "token.light.animation.intensity"),
        ],
      },
    ];
  }

}
