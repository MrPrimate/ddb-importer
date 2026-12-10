import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Obojima Toraf and Bolder's Master Cut, the "Master Cut: Leg Strike" DDB action: on a hit, the
 * target's speed drops by 10 feet, to no less than 10 feet, until the start of your next turn.
 * Speeds are formula fields, which take no clamped subtract, so the floor is an upgrade applied
 * after the subtraction (`max(speed - 10, 10)`); a target with no walking speed would gain 10 feet.
 */
export default class MasterCutLegStrike extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationCondition: "You hit with a melee weapon attack made with the -5 penalty",
      targetType: "creature",
      targetCount: 1,
      data: {
        range: rangePatch({ units: "spec", special: "Melee weapon reach", override: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Leg Strike",
        activityMatch: "Master Cut: Leg Strike",
        options: {
          expiry: "sourceStart",
          description: "Speed reduced by 10 feet (to a minimum of 10 feet) until the start of the striker's next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.subtractChange("10", 20, "system.attributes.movement.speeds.walk"),
          DDBEnricherData.ChangeHelper.upgradeChange("10", 21, "system.attributes.movement.speeds.walk"),
        ],
      },
    ];
  }

}
