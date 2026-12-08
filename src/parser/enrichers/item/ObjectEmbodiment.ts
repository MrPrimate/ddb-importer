import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Object Embodiment (Obojima: Tales from the Tall Grass): you become an object of your choice, as
 * if by True Polymorph, for 1 hour without Concentration. An object has no stat block to transform
 * into, so drinking applies the generic tracking effect for the hour and the object is by hand.
 */
export default class ObjectEmbodiment extends DDBEnricherData {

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
