import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Projected Thoughts (Obojima: Tales from the Tall Grass): for 1 hour a bubble above your head shows
 * your thoughts as silent illusory words or images. Drinking applies the generic tracking effect for
 * the potion's duration.
 */
export default class ProjectedThoughts extends DDBEnricherData {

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
