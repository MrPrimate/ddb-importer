import _Warlord from "./_Warlord";
import { activityRoll } from "../../data/ActivityShapes";

/**
 * Warlord Leadership Dice option. A Bonus Action spends one Leadership Die to take the Help action;
 * helping an ally attack, the target can be within 30 feet of the warlord instead of 5.
 *
 * Also shapes DDB's copies of the action on the features that change it (Charismatic Leadership
 * adds the Charisma modifier to the helped attack, Booming Shout doubles the range, Tactical
 * Flexibility allows an action), routed here by NAME_HINT_INCLUDES.
 */
export default class HelpfulWord extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: this.optionActivation,
      targetType: "ally",
      targetCount: 1,
      rangeType: "ft",
      rangeValue: this.rangeFor(30),
      ..._Warlord.spendDice(),
      ...(this.variant === "Charismatic Leadership"
        ? {
          data: {
            // the bonus is the warlord's Charisma, so it is rolled here rather than an effect on the ally
            roll: activityRoll({ formula: "@abilities.cha.mod", name: "Attack Roll Bonus" }),
          },
        }
        : {}),
    };
  }

}
