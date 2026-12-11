import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * Up to three creatures (one more per slot level above 1st) get +1 to Ranged weapon attack rolls
 * for the minute; the doubled weapon ranges are text.
 */
export default class AssistedAim extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creature",
          count: "3",
          choice: true,
          special: "One more creature per slot level above 1st",
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Assisted Aim",
        options: {
          durationSeconds: 60,
          description: "You have a +1 bonus to attack rolls with Ranged weapons, and their normal and long ranges are doubled.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "system.rolls.attack.rwak.bonus"),
        ],
      },
    ];
  }

}
