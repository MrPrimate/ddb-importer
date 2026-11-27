import DDBEnricherData from "../data/DDBEnricherData";

/** The rune stone gives the creature holding it Advantage on Charisma checks, applied to the holder. */
export default class SpeechmastersRune extends DDBEnricherData {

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
        name: "Speechmaster's Rune",
        options: {
          description: "While you hold the rune stone you have Advantage on Charisma checks. Remove this if you stop holding it.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.advantageAbilityCheckChange("cha"),
        ],
      },
    ];
  }

}
