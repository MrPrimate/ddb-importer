import DDBEnricherData from "../data/DDBEnricherData";
import RandomTableItem from "./_RandomTableItem";
import { activityDuration, rangePatch } from "../data/ActivityShapes";

/**
 * Planter Kernels (Humblewood Tales), the planting half of Kwark's Wondrous Kernels, as Tossable
 * Kernels: a bag holds one kind, set once by a d8 on the table, so the type roll spends nothing;
 * planting a seed (an action) uses one up, and its effect follows a minute later. Left to the prose
 * parser, the item was the flaming torch's save scraped from one row of the table.
 */
export default class PlanterKernels extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Plant Kernel",
      activationType: "action",
      activationCondition: "Plant a seed in nearby soil: 1 minute later its effect occurs (see the table in the description). What it grows withers into mush 1 hour after sprouting",
      addItemConsume: true,
      noTemplate: true,
      noeffect: true,
      removeDamageParts: true,
      data: {
        range: rangePatch({ units: "ft", value: "5", override: true }),
        target: { override: true, affects: { count: "", type: "space", choice: false, special: "" } } as I5eActivity["target"],
        duration: activityDuration({ units: "hour", value: "1" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      RandomTableItem.tableRoll("Kernel Type", "1d8", "The GM rolls once per bag found, or chooses from the table"),
    ];
  }

}
