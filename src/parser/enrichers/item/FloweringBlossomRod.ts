import DDBEnricherData from "../data/DDBEnricherData";
import { moveItemUseToCast, setItemCastUses } from "./_ItemActivities";
import { rangePatch } from "../data/ActivityShapes";

/**
 * AU rod. Druidcraft is at will; Plant Growth (Overgrowth only) and Insect Plague are each once per
 * dawn on their own cast. The primary activity is the Magic action, at will, that keeps plants in a
 * 5-foot Cube verdant for 1d4 days. The Budding rod's record carries Plant Growth's daily use as the
 * item's, which moves onto the cast.
 */
export default class FloweringBlossomRod extends DDBEnricherData {

  /** The at-will rejuvenation, shared by every rod of the family. */
  static rejuvenatePlants(): IDDBActivityData {
    return {
      name: "Rejuvenate Plants",
      activationType: "action",
      noConsumeTargets: true,
      data: {
        range: rangePatch({ units: "ft", value: "15", override: true }),
        target: {
          override: true,
          template: { count: "1", contiguous: false, type: "cube", size: "5", width: "", height: "", units: "ft" },
          affects: { count: "", type: "", choice: false, special: "Nonmagical plants" },
        },
        roll: { formula: "1d4", prompt: false, visible: true, name: "Days Verdant" },
      },
    };
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData | null {
    return FloweringBlossomRod.rejuvenatePlants();
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: ["Plant Growth", "Insect Plague"], unlimited: ["Druidcraft"] });
    moveItemUseToCast(this, "Plant Growth");
  }

}
