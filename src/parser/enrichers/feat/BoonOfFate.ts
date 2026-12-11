import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll, limitedUses, rangePatch } from "../data/ActivityShapes";

/**
 * Improve Fate: once used, it returns when you roll Initiative or finish a Short or Long Rest (a
 * Short Rest recovery also runs on a Long Rest).
 */
export default class BoonOfFate extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Improve Fate",
      addItemConsume: true,
      targetType: "creature",
      activationType: "special",
      activationCondition: "You or another creature within 60 feet succeeds on or fails a D20 Test",
      data: {
        range: rangePatch({ units: "ft", value: "60" }),
        roll: activityRoll({ formula: "2d4", name: "Roll Fate Dice" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({
        max: "1",
        spent: null,
        recovery: [{ period: "sr" }, { period: "initiative" }],
      }),
      retainUseSpent: true,
    };
  }

}
