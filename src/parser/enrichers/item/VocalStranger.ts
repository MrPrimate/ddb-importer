import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Vocal Stranger (Obojima: Tales from the Tall Grass): for 1 hour you can mimic the speech of a person
 * you are not familiar with. Drinking applies the generic tracking effect for the potion's duration.
 */
export default class VocalStranger extends DDBEnricherData {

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
