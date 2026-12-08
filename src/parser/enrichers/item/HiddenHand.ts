import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Hidden Hand (Obojima: Tales from the Tall Grass): for 24 hours you have telekinetic powers as if
 * under the Telekinesis spell. Nothing in it can be automated, so drinking applies the generic
 * tracking effect for the potion's duration.
 */
export default class HiddenHand extends DDBEnricherData {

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
