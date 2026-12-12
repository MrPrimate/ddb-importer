import DDBEnricherData from "../../data/DDBEnricherData";
import { feetRange, targetPatch } from "../../data/ActivityShapes";

/**
 * Disrupt Concentration: one concentrating spellcaster within 30 feet saves or loses concentration,
 * a single-target save rather than an area. Ending the concentration is by hand.
 */
export default class DisruptConcentration extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      noTemplate: true,
      data: {
        range: feetRange(30),
        target: targetPatch({ override: true, type: "creature", count: "1", special: "One spellcaster concentrating on a spell that the devil can see" }),
      },
    };
  }

}
