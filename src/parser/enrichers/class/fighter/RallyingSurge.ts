import DDBEnricherData from "../../data/DDBEnricherData";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class RallyingSurge extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      // rides on Action Surge, which spends its own use
      noConsumeTargets: true,
      activationType: "special",
      activationCondition: "You use Action Surge",
      targetType: "ally",
      targetCount: "max(1, @abilities.cha.mod)",
      data: {
        target: targetPatch({
          type: "ally",
          template: templatePatch({ contiguous: false, type: "radius", size: `@scale.${this.subclassIdentifier("Banneret")}.group-recovery`, units: "ft" }),
        }),
      },
    };
  }

}
