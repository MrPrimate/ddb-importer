import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Valda's Spire Field Commander, the "Field Commander: Command" DDB action: one ally within 60
 * feet that can hear you takes a limited action as a Reaction.
 */
export default class FieldCommanderCommand extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "action",
      targetType: "ally",
      targetCount: 1,
      data: {
        range: rangePatch({ units: "ft", value: 60, override: true }),
      },
    };
  }

}
