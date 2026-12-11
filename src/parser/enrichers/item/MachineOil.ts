import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Machine Oil (Obojima: Tales from the Tall Grass): poured over a working machine, it powers the device
 * for 1 minute as if whelmed by a spirit or activated by the Jolt spell. Pour targets the machine (the
 * parse targeted a creature).
 */
export default class MachineOil extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Pour",
      overrideTarget: true,
      noTemplate: true,
      activationCondition: "The machine functions as if whelmed by a spirit or activated by the Jolt spell",
      data: {
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "machine in working condition",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "minute", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

}
