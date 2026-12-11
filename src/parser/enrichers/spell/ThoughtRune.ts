import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/** The rune stone gives the creature holding it Advantage on Intelligence and Wisdom checks and saves, applied to the holder. */
export default class ThoughtRune extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The creature holding the stone",
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Thought Rune",
        options: {
          description: "While you hold the rune stone you have Advantage on Intelligence and Wisdom checks and saving throws. Remove this if you stop holding it.",
        },
        changes: ["int", "wis"].flatMap((ability) => [
          DDBEnricherData.ChangeHelper.advantageAbilityCheckChange(ability),
          DDBEnricherData.ChangeHelper.advantageAbilitySaveChange(ability),
        ]),
      },
    ];
  }

}
