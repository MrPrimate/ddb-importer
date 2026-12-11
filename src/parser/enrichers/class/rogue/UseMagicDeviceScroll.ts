import DDBEnricherData from "../../data/DDBEnricherData";
import { activityCheck } from "../../data/ActivityShapes";

export default class UseMagicDeviceScroll extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CHECK;
  }

  /** Scaling is the scroll's spell level, giving the DC of 10 plus that level. */
  override get activity(): IDDBActivityData {
    return {
      name: "Scroll",
      activationType: "special",
      activationCondition: "When you use a Spell Scroll of level 2 or higher",
      addConsumptionScalingMax: "9",
      data: {
        check: activityCheck({
          ability: "int",
          associated: "arc",
          dc: "10 + @scaling",
        }),
      },
    };
  }

}
