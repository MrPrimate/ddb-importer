import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Liquid Disguise (Obojima: Tales from the Tall Grass): you take on the visage of the random
 * humanoid the potion was brewed from for 24 hours. Nothing in it can be automated, so drinking applies
 * the generic tracking effect for the potion's duration.
 */
export default class LiquidDisguise extends DDBEnricherData {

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
