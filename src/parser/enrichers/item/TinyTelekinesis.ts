import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Tiny Telekinesis (Obojima: Tales from the Tall Grass): for 1 minute you can use an action to move an
 * unworn, uncarried object of up to 1 pound within 60 feet up to 30 feet with your mind. Drinking
 * applies the generic tracking effect for the potion's duration; each move is by hand.
 */
export default class TinyTelekinesis extends DDBEnricherData {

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
