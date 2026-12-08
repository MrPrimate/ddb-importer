import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Homeward Tonic (Obojima: Tales from the Tall Grass): for 24 hours you know the direction of the
 * place you consider home, on the same plane. Nothing in it can be automated, so drinking applies
 * the generic tracking effect for the potion's duration.
 */
export default class HomewardTonic extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
    };
  }

  override get override(): IDDBOverrideData {
    return { trackingEffect: true };
  }

}
