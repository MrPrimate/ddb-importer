import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * Each touched Medium or smaller creature (one more per slot level above 3rd) has Advantage on
 * ability checks. Ending the spell on itself to turn a failed check into a success is text.
 */
export default class Luckfingers extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creature",
          count: "@item.level - 2",
          choice: false,
          special: "Medium or smaller",
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Luckfingers",
        options: {
          description: "You have Advantage on ability checks. When you fail one, you can end the spell on yourself to succeed instead.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleAdvantageChange("check"),
        ],
      },
    ];
  }

}
