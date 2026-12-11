import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/** The creature that provoked the opportunity attack has its speed reduced by 10 feet until the start of the caster's next turn. */
export default class RootGrab extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The creature that provoked the opportunity attack",
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Root Grab",
        options: {
          expiry: "sourceStart",
          description: "Roots grasp at you: your speed is reduced by 10 feet until the start of the caster's next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementBonusChange("-10"),
        ],
      },
    ];
  }

}
