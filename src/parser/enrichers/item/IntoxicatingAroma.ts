import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Intoxicating Aroma (Obojima: Tales from the Tall Grass): you smell of fine perfume for 22 years.
 * Nothing in it can be automated, so drinking applies the generic tracking effect for its duration.
 */
export default class IntoxicatingAroma extends DDBEnricherData {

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
