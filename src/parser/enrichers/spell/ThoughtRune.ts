import DDBEnricherData from "../data/DDBEnricherData";

/** The rune stone gives the creature holding it Advantage on Intelligence and Wisdom checks and saves, applied to the holder. */
export default class ThoughtRune extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: { override: true, affects: { count: "1", type: "creature", choice: false, special: "The creature holding the stone" }, template: {} },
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
