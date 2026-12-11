import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Liquid Mending (Obojima: Tales from the Tall Grass): poured over an object, it repairs a single
 * break or tear in it, as the Mending spell. Pour targets the object (the parse targeted a creature).
 */
export default class LiquidMending extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Pour",
      overrideTarget: true,
      noTemplate: true,
      activationCondition: "Repairs a single break or tear in the object, as the Mending spell",
      data: {
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
