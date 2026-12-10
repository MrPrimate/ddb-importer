import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Moonseeker's Lantern of Safe Returns (Book of Ebon Tides): an action and the command word make it
 * float at your shoulder, shedding bright light in a 30-foot radius and dim light 30 feet beyond (a
 * token light on you); you and companions within 30 feet of it can't be surprised unless incapacitated
 * by something other than nonmagical sleep. In the Shadow Realm it points toward Corremel.
 */
export default class MoonseekersLanternOfSafeReturns extends DDBEnricherData {

  static LIGHT = "Light the Lantern";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: MoonseekersLanternOfSafeReturns.LIGHT,
      activationType: "action",
      activationCondition: "Speak the command word; you and companions within 30 feet of the lantern can't be surprised",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until you speak the command word again"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Moonseeker's Lantern: Light",
        activityMatch: MoonseekersLanternOfSafeReturns.LIGHT,
        options: {
          transfer: false,
          description: "The lantern floats at your shoulder, shedding bright light in a 30-foot radius and dim light for an additional 30 feet. You and companions within 30 feet of it can't be surprised.",
        },
        tokenChanges: [
          helper.upgradeChange("30", 20, "token.light.bright"),
          helper.upgradeChange("60", 20, "token.light.dim"),
        ],
      },
    ];
  }

}
