import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Hsirebbig (Obojima: Tales from the Tall Grass): for 24 hours your speech is gibberish to anyone
 * not also under its effects. Nothing in it can be automated, so drinking applies the generic
 * tracking effect for the potion's duration.
 */
export default class Hsirebbig extends DDBEnricherData {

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
