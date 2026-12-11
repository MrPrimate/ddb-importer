import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, activityRoll, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Liquid Lockpick (Obojima: Tales from the Tall Grass): poured into a lock, it lowers the DC to pick
 * it by 1d4 for 1 hour, once per lock. Pour targets the lock and rolls the reduction (the parse
 * targeted a creature).
 */
export default class LiquidLockpick extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Pour",
      overrideTarget: true,
      noTemplate: true,
      activationCondition: "The DC to pick the lock drops by the DC Reduction roll for 1 hour",
      data: {
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "lock not already loosened by this potion",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        roll: activityRoll({ formula: "1d4", name: "DC Reduction" }),
        duration: activityDuration({ units: "hour", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

}
