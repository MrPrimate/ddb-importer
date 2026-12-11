import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch, targetPatch } from "../data/ActivityShapes";

/**
 * Unfurling the cloak is a free Bonus Action toggle that sheds light; it spends nothing (eating the
 * fungus is by hand).
 */
export default class BrightFungalCloak extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Unfurl",
      activationType: "bonus",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      data: {
        duration: durationPatch({ units: "perm", override: true }),
        target: targetPatch({ type: "self", count: "", choice: false, special: "", override: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Unfurled",
        options: { transfer: false },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("5", 20, "token.light.bright"),
          DDBEnricherData.ChangeHelper.upgradeChange("10", 20, "token.light.dim"),
          DDBEnricherData.ChangeHelper.overrideChange("#a8e6a1", 20, "token.light.color"),
          DDBEnricherData.ChangeHelper.overrideChange("0.25", 20, "token.light.alpha"),
        ],
      },
    ];
  }

}
