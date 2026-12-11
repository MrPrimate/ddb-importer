import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * A willing creature touched is shrouded: other creatures subtract 1d4 from Wisdom (Insight or
 * Perception) checks made against it. Those checks do not target the creature, so the penalty is
 * the effect's description.
 */
export default class MysteriousPresence extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A willing creature you touch",
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Mysterious Presence",
        options: {
          description: "Other creatures subtract 1d4 from any Wisdom (Insight or Perception) checks made against you.",
        },
      },
    ];
  }

}
