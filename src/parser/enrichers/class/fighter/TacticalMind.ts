import DDBEnricherData from "../../data/DDBEnricherData";
import { activityRoll } from "../../data/ActivityShapes";

export default class TacticalMind extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Add Bonus",
      activationType: "special",
      activationCondition: "When you fail an ability check",
      data: {
        roll: activityRoll({ formula: "1d10", name: "Roll Ability Check Bonus", visible: false }),
      },
    };
  }

}
