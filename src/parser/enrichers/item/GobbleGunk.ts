import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Gobble Gunk (Obojima: Tales from the Tall Grass): for 1 hour you can eat anything that fits in
 * your mouth with no ill effect, and magic objects eaten come back up when the hour ends. Nothing
 * in it can be automated, so drinking applies the generic tracking effect for the potion's
 * duration.
 */
export default class GobbleGunk extends DDBEnricherData {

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
