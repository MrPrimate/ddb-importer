import DDBEnricherData from "../../data/DDBEnricherData";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class TeamTactics extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      // rides on Group Recovery, which spends its own use
      noConsumeTargets: true,
      activationCondition: "You use Group Recovery",
      activationType: "special",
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

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Team Tactics",
        changes: [
          // to do: add advantage on all d20 test
        ],
      },
    ];
  }

}
