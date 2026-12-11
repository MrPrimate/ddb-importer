import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll, specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Move A Thing (Obojima: Tales from the Tall Grass): poured over an object of 500 pounds or less, it
 * loses up to 1d100 pounds at the start of every hour until it weighs 10 pounds, which it keeps for 1
 * week. Pour targets the object and rolls the first hour's loss (the parse targeted a creature).
 */
export default class MoveAThing extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Pour",
      overrideTarget: true,
      noTemplate: true,
      activationCondition: "Roll Weight Lost at the start of every hour until the object weighs 10 pounds",
      data: {
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "object weighing 500 pounds or less",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        roll: activityRoll({ formula: "1d100", name: "Weight Lost" }),
        duration: specialDuration("Until it weighs 10 pounds, then 1 week"),
      } as Partial<I5eActivity>,
    };
  }

}
