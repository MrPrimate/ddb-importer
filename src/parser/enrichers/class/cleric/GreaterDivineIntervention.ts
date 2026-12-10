import DDBEnricherData from "../../data/DDBEnricherData";
import { activityRoll } from "../../data/ActivityShapes";

export default class GreaterDivineIntervention extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        roll: activityRoll({ formula: "2d4", name: "Long rests till next intervention", visible: false }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [];
  }

}
