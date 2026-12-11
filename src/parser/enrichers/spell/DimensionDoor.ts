import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

export default class DimensionDoor extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Teleport",
      activationType: "action",
      overrideActivation: true,
      data: {
        target: targetPatch({
          type: "willing",
          count: "2",
          special: "Control the caster and, optionally, one willing creature within 5 feet of the caster. Companion size restrictions are adjudicated manually.",
          prompt: false,
          override: true,
        }),
      },
    };
  }

}
