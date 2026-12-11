import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * The touched willing creature (one more per slot level above 1st) can't be perceived by Fey,
 * Fiends, Celestials and Undead; the marker carries the conditions that end it early.
 */
export default class NeutralizeAura extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "willing",
          count: "1",
          choice: false,
          special: "One more creature per slot level above 1st",
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Neutralize Aura",
        options: {
          description: "Fey, Fiends, Celestials and Undead can't perceive you. The spell ends on you right after you make an attack roll, deal damage, cast a spell or move within 5 feet of one of those creatures.",
        },
      },
    ];
  }

}
