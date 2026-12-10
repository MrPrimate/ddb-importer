import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Glowskin (Obojima: Tales from the Tall Grass): for 4 hours your skin sheds bright light in a
 * 30-foot radius and dim light for an additional 30 feet. The parse had no light.
 */
export default class Glowskin extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "hour", value: "4" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Glowskin",
        changes: [
          helper.upgradeChange("30", 20, "token.light.bright"),
          helper.upgradeChange("60", 20, "token.light.dim"),
        ],
        options: { transfer: false, durationSeconds: 14400, description: "Your skin sheds bright light in a 30-foot radius and dim light for an additional 30 feet." },
      },
    ];
  }

}
