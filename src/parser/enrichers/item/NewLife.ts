import DDBEnricherData from "../data/DDBEnricherData";

/**
 * New Life (Obojima: Tales from the Tall Grass): you take on the perfect illusory form of the
 * humanoid the brewer chose for 7 years or until removed as a curse; only creatures that detect magic
 * or see through illusions notice. Drinking applies the generic tracking effect for the 7 years.
 */
export default class NewLife extends DDBEnricherData {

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
