import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch, instantDuration, specialRange } from "../data/ActivityShapes";

/**
 * Quiver of Energy (Exploring Eberron): the first time each turn you hit with a weapon attack using
 * ammunition drawn from the quiver, the attack deals an extra 1d6 damage of the type chosen at the end
 * of your last Long Rest: cold, fire, lightning or poison, picked in the damage roll. DDB's parse
 * gave the extra die no type.
 */
export default class QuiverOfEnergy extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Energy Ammunition",
      activationType: "special",
      activationCondition: "The first time each turn you hit a target with a weapon attack using ammunition drawn from the quiver; the type is the one chosen when you last finished a Long Rest",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: specialRange("The creature hit"),
        duration: instantDuration(),
        damage: damagePatch({
          includeBase: false,
          // the die is part of the ammunition's hit, so a critical hit doubles it
          critical: true,
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["cold", "fire", "lightning", "poison"] })],
        }),
      } as Partial<I5eActivity>,
    };
  }

}
