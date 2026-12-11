import DDBEnricherData from "../data/DDBEnricherData";
import { activityCheck } from "../data/ActivityShapes";

/**
 * Northlands Fjord Jumper, the "Safe Diving" DDB action: falling into a liquid, your Reaction and
 * a DC 15 Strength (Athletics) or Dexterity (Acrobatics) check, made with Advantage, negates the
 * fall damage. DDB builds a Strength save for a target; it is your own check.
 */
export default class SafeDiving extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CHECK;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
      activationType: "reaction",
      activationCondition: "You fall into a liquid such as water: roll the check with Advantage to take no fall damage",
      targetType: "self",
      rangeSelf: true,
      data: {
        check: activityCheck({
          associated: ["ath", "acr"],
          dc: "15",
        }),
      },
    };
  }

}
