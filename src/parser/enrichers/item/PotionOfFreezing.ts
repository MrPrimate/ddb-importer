import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Potion of Freezing (Obojima: Tales from the Tall Grass): poured into a liquid, it freezes up to a
 * 20-foot cube of it solid for 1 hour, after which it thaws. Pour targets the liquid (the parse
 * targeted a touched creature).
 */
export default class PotionOfFreezing extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Pour",
      activationType: "action",
      overrideActivation: true,
      overrideTarget: true,
      noTemplate: true,
      data: {
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "A liquid, no more than a 20-foot cube of it",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "hour", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

}
