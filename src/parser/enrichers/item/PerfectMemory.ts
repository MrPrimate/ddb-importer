import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Perfect Memory (Obojima: Tales from the Tall Grass): for 1 hour everything you see and hear is
 * recorded in your memory, recallable for 24 hours. Drinking applies the generic tracking effect for
 * the potion's duration.
 */
export default class PerfectMemory extends DDBEnricherData {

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
