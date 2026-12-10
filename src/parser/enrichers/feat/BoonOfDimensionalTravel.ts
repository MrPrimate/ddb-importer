import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Blink Steps: a free teleport of up to 30 feet right after the Attack or Magic action, as dnd5e's
 * Teleport activity (the official item's is a utility, without the teleport workflow).
 */
export default class BoonOfDimensionalTravel extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Blink Steps",
      activationType: "special",
      activationCondition: "Immediately after you take the Attack action or the Magic action",
      targetType: "self",
      data: {
        range: rangePatch({ units: "ft", value: "30", override: true }),
      },
    };
  }

}
