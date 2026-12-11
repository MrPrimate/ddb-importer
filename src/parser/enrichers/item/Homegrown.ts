import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Homegrown (Obojima: Tales from the Tall Grass): poured over an unobstructed surface at least 50
 * feet square, it foams and after 1 minute becomes a furnished home of grand size. Pour targets the
 * surface; the minute is the wait before the house appears, not a duration.
 */
export default class Homegrown extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Pour",
      overrideTarget: true,
      noTemplate: true,
      activationCondition: "After 1 minute a furnished home of grand size appears in the space",
      data: {
        target: targetPatch({
          type: "space",
          count: "1",
          choice: false,
          special: "An unobstructed surface at least 50 feet square",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
