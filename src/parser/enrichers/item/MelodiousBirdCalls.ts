import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Melodious Bird Calls (Obojima: Tales from the Tall Grass): you can perfectly mimic the call of
 * any songbird for 24 hours. Drinking applies the generic tracking effect for the potion's duration.
 */
export default class MelodiousBirdCalls extends DDBEnricherData {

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
