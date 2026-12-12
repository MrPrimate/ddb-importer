import DDBEnricherData from "../../data/DDBEnricherData";
import { selfRange, targetPatch } from "../../data/ActivityShapes";

/**
 * Psychic Wail: "every creature within 30 feet of the warp witch" is an area around the witch, and
 * DDB's "until the end of the warp witches next turn" drops the possessive the parser reads a turn
 * edge from, so the Incapacitated condition is rebuilt to end at the end of the witch's next turn.
 */
export default class PsychicWail extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        range: selfRange(),
        target: targetPatch({ type: "creature", count: "" }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Status: Incapacitated",
        statuses: ["Incapacitated"],
        options: { expiry: "sourceEnd" },
      },
    ];
  }

}
