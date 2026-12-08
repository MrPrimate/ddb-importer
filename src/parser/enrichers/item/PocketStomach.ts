import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Pocket Stomach (Obojima: Tales from the Tall Grass): for 1 hour your stomach works as a bag of
 * holding for anything that fits in your mouth. Drinking applies the generic tracking effect for the
 * potion's duration.
 */
export default class PocketStomach extends DDBEnricherData {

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
