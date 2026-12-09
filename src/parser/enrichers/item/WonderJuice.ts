import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Wonder Juice (Obojima: Tales from the Tall Grass): for 1 minute everything you wear or carry counts
 * as magical, so your weapons overcome resistance and immunity to nonmagical attacks. Drinking applies
 * the generic tracking effect for the potion's duration; the magical attacks are by hand.
 */
export default class WonderJuice extends DDBEnricherData {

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
