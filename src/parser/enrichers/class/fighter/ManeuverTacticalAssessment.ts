import DDBEnricherData from "../../data/DDBEnricherData";
import Maneuver from "./Maneuver";
import { activityCheck } from "../../data/ActivityShapes";

export default class ManeuverTacticalAssessment extends Maneuver {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.CHECK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Tactical Assessment Check",
      targetType: "self",
      activationType: "special",
      addItemConsume: true,
      data: {
        check: activityCheck({
          associated: ["his", "inv", "ins"],
          bonus: this.diceString,
          visible: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [];
  }

}
