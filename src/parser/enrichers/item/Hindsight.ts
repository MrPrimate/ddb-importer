import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Hindsight (Obojima: Tales from the Tall Grass): poured over an object and licked off, it reveals a
 * minor but useful bit of information about the object. Pour targets the object; the fact is the GM's.
 */
export default class Hindsight extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Pour",
      overrideTarget: true,
      noTemplate: true,
      activationCondition: "Lick the brew off the object to learn a minor but useful fact about it",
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
