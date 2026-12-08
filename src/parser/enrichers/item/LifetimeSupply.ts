import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Lifetime Supply (Obojima: Tales from the Tall Grass): your hair grows (1d4 + 2) x 100 feet, then
 * after 1 minute it all falls out. Drink rolls the length (the parse targeted a touched creature).
 */
export default class LifetimeSupply extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        roll: { formula: "(1d4 + 2) * 100", name: "Feet of Hair", prompt: false, visible: true },
        duration: { value: "1", units: "minute", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

}
