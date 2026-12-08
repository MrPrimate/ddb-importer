import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Potion of Reprieve (Obojima: Tales from the Tall Grass): for 1 hour you gain the benefit of one
 * effect of your choice from the Greater Restoration spell, which returns when the potion ends.
 * Drinking applies the generic tracking effect for the potion's duration; the chosen benefit is by
 * hand.
 */
export default class PotionOfReprieve extends DDBEnricherData {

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
