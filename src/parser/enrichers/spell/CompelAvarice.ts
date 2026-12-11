import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * A failed Wisdom save compels the target to seize the object the caster chose, the marker. A
 * creature immune to the Charmed condition succeeds automatically, which is text.
 */
export default class CompelAvarice extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({ type: "creature", count: "1", choice: false, special: "", override: true }),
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
