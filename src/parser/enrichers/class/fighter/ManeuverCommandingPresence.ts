import DDBEnricherData from "../../data/DDBEnricherData";
import Maneuver from "./Maneuver";
import { activityCheck } from "../../data/ActivityShapes";

export default class ManeuverCommandingPresence extends Maneuver {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.CHECK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Commanding Presence Check",
      targetType: "self",
      activationType: "special",
      addItemConsume: true,
      data: {
        check: activityCheck({
          ability: "cha",
          associated: ["itm", "prf", "per"],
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
