import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * The bond gives the caster and up to three other willing creatures (one more per slot level above
 * 2nd) +5 feet of speed for the hour. The reaction move toward another bonded creature at the end of
 * a bonded creature's turn is in the effect's description.
 */
export default class AtYourSide extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: targetPatch({
          type: "creature",
          count: "@item.level + 2",
          choice: true,
          special: "You and up to three willing creatures (one more per slot level above 2nd)",
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "At Your Side",
        options: {
          description: "Your speed increases by 5 feet. Whenever another creature bonded by the spell ends its turn, you can use your reaction to move up to half your speed toward a bonded creature.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementBonusChange("5"),
        ],
      },
    ];
  }

}
