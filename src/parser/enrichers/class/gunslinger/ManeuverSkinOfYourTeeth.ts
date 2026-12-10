import DDBEnricherData from "../../data/DDBEnricherData";
import { activityRoll } from "../../data/ActivityShapes";

export default class ManeuverSkinOfYourTeeth extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      activationType: "reaction",
      activationCondition: "When a creature you can see hits you with an attack roll",
      data: {
        roll: activityRoll({ formula: "1@scale.gunslinger.risk.die", name: "Risk Die" }),
      },
    };
  }

}
