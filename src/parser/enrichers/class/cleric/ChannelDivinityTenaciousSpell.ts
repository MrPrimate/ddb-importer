import DDBEnricherData from "../../data/DDBEnricherData";
import { activityRoll, rangePatch } from "../../data/ActivityShapes";

export default class ChannelDivinityTenaciousSpell extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "special",
      activationCondition: "A creature succeeds on a save against your spell",
      data: {
        roll: activityRoll({ formula: "1d6", name: "Save Penalty" }),
        range: rangePatch({ units: "spec" }),
      },
    };
  }

}
