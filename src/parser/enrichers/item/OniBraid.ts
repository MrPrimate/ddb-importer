import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Oni Braid (Frontiers of Eberron: Quickstone): while wearing it, speaking its command word makes
 * you exactly 5 feet 10 inches tall and Medium until you speak it again (a size override effect,
 * removed by hand when you speak the word again).
 */
export default class OniBraid extends DDBEnricherData {

  static WORD = "Speak the Command Word";

  override get activity(): IDDBActivityData {
    return {
      name: OniBraid.WORD,
      activationCondition: "While wearing the braid. Speak the word again to return to your true height: remove the effect",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: specialDuration("Until you speak it again") } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Oni Braid",
      activityMatch: OniBraid.WORD,
      options: { transfer: false, durationSeconds: null, expiry: null, description: "Your height is exactly 5 feet 10 inches and your size is Medium." },
      changes: [DDBEnricherData.ChangeHelper.overrideChange("med", 30, "system.traits.size")],
    }];
  }

}
