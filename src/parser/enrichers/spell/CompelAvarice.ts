import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A failed Wisdom save compels the target to seize the object the caster chose, the marker. A
 * creature immune to the Charmed condition succeeds automatically, which is text.
 */
export default class CompelAvarice extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Compel Avarice: Compelled",
        options: {
          description: "You are compelled to take the object the caster chose: steal it if you can, otherwise fight its holder. Once you have it, you flee from all other creatures to guard it jealously until the spell ends.",
        },
      },
    ];
  }

}
