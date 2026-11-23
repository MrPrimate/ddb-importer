import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Reincarnate: the new body's form comes from a table roll, d100 in the 2014 printing and d10 in
 * the 2024 one.
 */
export default class Reincarnate extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        roll: {
          prompt: false,
          visible: true,
          formula: this.is2014 ? "1d100" : "1d10",
          name: this.is2014 ? "New Race" : "New Species",
        },
      },
    };
  }

}
