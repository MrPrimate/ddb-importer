import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Strixhaven Pennant (Strixhaven: A Curriculum of Chaos): while you wave it, it sheds bright light
 * in a 10-foot radius and dim light 10 feet beyond, a light effect Wave the Pennant applies to you
 * (as the Witchlight Watch's glow). The parse read the light's 10 feet as an area.
 */
export default class StrixhavenPennant extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Wave the Pennant",
      activationType: "special",
      activationCondition: "The symbol glitters while you wave it; remove the effect when you stop",
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Strixhaven Pennant: Light",
      activityMatch: "Wave the Pennant",
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "The waving pennant sheds bright light in a 10-foot radius and dim light for an additional 10 feet.",
      },
      tokenChanges: [
        helper.upgradeChange(10, 20, "token.light.bright"),
        helper.upgradeChange(20, 20, "token.light.dim"),
      ],
    }];
  }

}
