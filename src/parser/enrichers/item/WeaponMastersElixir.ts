import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Weapon Master's Elixir (Obojima: Tales from the Tall Grass): for 24 hours you have proficiency with
 * one melee weapon of your choice. Drinking applies the generic tracking effect for the potion's
 * duration; the proficiency is chosen and added by hand.
 */
export default class WeaponMastersElixir extends DDBEnricherData {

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
