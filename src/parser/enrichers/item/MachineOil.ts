import DDBEnricherData from "../data/DDBEnricherData";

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
        target: {
          override: true,
          affects: { type: "object", count: "1", choice: false, special: "machine in working condition" },
          template: { contiguous: false, type: "", size: "", units: "ft", count: "" },
        },
        duration: { value: "1", units: "minute", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

}
