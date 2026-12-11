import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * DDB targeted one creature. The bolt strikes a creature or object the caster can see and leaps to
 * up to five more within 30 feet of it, each making the Dexterity save. A target that fails gains a
 * Contamination Level, as does the caster; both are recorded by hand.
 */
export default class StormOfContamination extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creatureOrObject",
          count: "6",
          choice: true,
          special: "A first target you can see and up to five others within 30 feet of it",
          override: true,
        }),
      },
    };
  }

}
