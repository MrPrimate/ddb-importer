import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Spiritual Rebuke (Obojima: Tales from the Tall Grass): poured, it stains the earth into a 10-foot
 * cube void of magic, as Antimagic Field, for 1 year. Pour places the cube (the parse targeted a
 * touched creature); the antimagic is by hand.
 */
export default class SpiritualRebuke extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Pour",
      activationType: "action",
      overrideActivation: true,
      activationCondition: "The cube is void of magic, as if under the effects of Antimagic Field",
      overrideTarget: true,
      data: {
        target: {
          override: true,
          affects: { type: "space", count: "", choice: false, special: "" },
          template: { contiguous: false, type: "cube", size: "10", units: "ft", count: "1" },
        },
        duration: { value: "1", units: "year", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

}
