import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Pathseeking (Obojima: Tales from the Tall Grass): for 1 hour you see the tracks a Secret Path potion
 * leaves, and into the Spirit Realm (Ethereal Plane). Drinking applies the generic tracking effect for
 * the potion's duration.
 */
export default class Pathseeking extends DDBEnricherData {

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
