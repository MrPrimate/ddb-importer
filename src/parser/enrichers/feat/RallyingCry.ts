import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Purple Dragon Rook's Rallying Cry (DDB's action): when you roll Initiative, up to your
 * Proficiency Bonus of creatures you can see within 30 feet gain Heroic Inspiration, once per Long
 * Rest. Initiative activation and the creature count follow the official feat.
 */
export default class RallyingCry extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "encounter",
      activationCondition: "When you roll Initiative and don't have the Incapacitated condition",
      data: {
        range: rangePatch({ units: "ft", value: "30", override: true }),
        target: {
          override: true,
          affects: { count: "@prof", type: "creature", choice: true, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

}
