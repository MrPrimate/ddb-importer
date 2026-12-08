import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Paranoia (Obojima: Tales from the Tall Grass): for 8 hours you can't be surprised. Drinking applies
 * the generic tracking effect for the potion's duration (surprise is by hand).
 */
export default class Paranoia extends DDBEnricherData {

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
