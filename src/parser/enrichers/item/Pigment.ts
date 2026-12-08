import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Pigment (Obojima: Tales from the Tall Grass): for 8 hours you can produce oil paints from your
 * fingertips. Drinking applies the generic tracking effect for the potion's duration.
 */
export default class Pigment extends DDBEnricherData {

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
