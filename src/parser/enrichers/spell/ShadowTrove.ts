import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The portal lasts 1 hour, plus 2 hours for each slot level above 3rd, so the cast's duration reads
 * the slot level.
 */
export default class ShadowTrove extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        duration: {
          override: true,
          value: "1 + (2 * (@item.level - 3))",
          units: "hour",
          concentration: false,
          special: "",
        },
      },
    };
  }

}
