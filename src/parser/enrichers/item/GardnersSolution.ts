import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Gardner's Solution (Obojima: Tales from the Tall Grass): rubbed on a plant, the plant grows to
 * full maturity at once, within the space it has. The activity targets the plant (drinking it does
 * nothing).
 */
export default class GardnersSolution extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Rub on a Plant",
      overrideTarget: true,
      noTemplate: true,
      activationCondition: "The plant grows to full maturity at once, stopping when it fills the space; drunk, it does nothing",
      data: {
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "A plant",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
