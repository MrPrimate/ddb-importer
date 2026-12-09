import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Water Breathing (Obojima: Tales from the Tall Grass): for 1 hour you can breathe underwater. Drinking
 * applies the generic tracking effect for the potion's duration.
 */
export default class WaterBreathing extends DDBEnricherData {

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
