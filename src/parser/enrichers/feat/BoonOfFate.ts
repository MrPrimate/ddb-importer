import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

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
        roll: {
          prompt: false,
          visible: true,
          formula: "2d4",
          name: "Roll Fate Dice",
        },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: {
        spent: null,
        max: "1",
        recovery: [
          { period: "sr", type: "recoverAll", formula: undefined },
          { period: "initiative", type: "recoverAll", formula: undefined },
        ],
      },
      retainUseSpent: true,
    };
  }

}
