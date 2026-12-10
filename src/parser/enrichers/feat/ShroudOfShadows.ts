import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Shadow Pact's Shroud of Shadows (DDB's action): a Bonus Action Dim Light emanation around you for
 * 1 minute. DDB's 5-foot area made the activity place a region and target the creatures in it, so
 * the Dim Light effect (built on the feat) could land on them; it targets yourself with no area.
 */
export default class ShroudOfShadows extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      targetType: "self",
      data: {
        range: rangePatch({ units: "self", value: null, override: true }),
        target: {
          override: true,
          affects: { count: "", type: "self", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

}
