import DDBEnricherData from "../data/DDBEnricherData";
import GenericLightSource from "./GenericLightSource";
import { itemFeature } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Lantern, Traveler's (Humblewood Tales): bright light in 15 feet and dim light 15 feet more, for 6
 * hours on a flask of oil; an action lowers the hood to dim light in 5 feet. Lighting it spends oil
 * (by hand), not the lantern, which DDB's parse used up. The lowered hood only downgrades the light, so
 * it sheds nothing once the lantern goes out.
 */
export default class TravelersLantern extends GenericLightSource {

  static HOOD = "Lower the Hood";

  override get activity(): IDDBActivityData {
    return {
      ...super.activity,
      activationType: "action",
      activationCondition: "Light the lantern with a flask of oil (spend it by hand): it burns for 6 hours",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        duration: activityDuration({ units: "hour", value: "6" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(TravelersLantern.HOOD, {
        activationType: "action",
        condition: "Lower the hood to reduce the light, or raise it again",
        duration: { value: "", units: "spec", special: "Until the hood is raised" },
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Traveler's Lantern Light",
        activityMatch: "Light",
        options: { transfer: false, durationSeconds: 21600 },
        changes: [
          helper.upgradeChange("30", 20, "token.light.dim"),
          helper.upgradeChange("15", 20, "token.light.bright"),
          helper.overrideChange("#f8c377", 20, "token.light.color"),
          helper.overrideChange("0.4", 20, "token.light.alpha"),
          helper.overrideChange("2", 20, "token.light.animation.intensity"),
          helper.overrideChange("torch", 20, "token.light.animation.type"),
          helper.overrideChange("2", 20, "token.light.animation.speed"),
        ],
      },
      {
        name: "Traveler's Lantern: Hood Lowered",
        activityMatch: TravelersLantern.HOOD,
        options: { transfer: false, durationSeconds: null, expiry: null, description: "The lantern sheds only dim light in a 5-foot radius. This lowers any other light on your token too. Remove this effect when the hood is raised or the lantern goes out." },
        // after the light's upgrades: down to dim 5 while lit, nothing while unlit
        changes: [
          helper.downgradeChange("0", 30, "token.light.bright"),
          helper.downgradeChange("5", 30, "token.light.dim"),
        ],
      },
    ];
  }

}
