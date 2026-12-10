import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Wrathful Spirit (Obojima: Tales from the Tall Grass): drinking it, you roll 2d8; for 1 minute,
 * whenever you cast a spell, one target it damaged takes extra Force damage equal to that roll.
 * Drink targets you, rolls the 2d8 and applies the generic tracking effect; adding the roll to a
 * spell's damage is by hand.
 */
export default class WrathfulSpirit extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      activationCondition: "Whenever you cast a spell this minute, one target that took damage from it takes extra Force damage equal to the roll",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        roll: activityRoll({ formula: "2d8", name: "Extra Force Damage" }),
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return { trackingEffect: true };
  }

}
