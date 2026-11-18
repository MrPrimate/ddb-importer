import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Heliana's Cat's Caress, the "Cat's Caress: Bonus Attack" DDB action: up to two attacks with the
 * claw in your other hand. Dropping the ability modifier from the damage is dnd5e's off-hand
 * attack mode, which a Light claw offers, so the attacks are made from the claw itself.
 */
export default class CatsCaressBonusAttack extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationCondition: "After you take the Attack action with a claw; attack with the other claw's off-hand mode, up to twice",
      targetType: "self",
    };
  }

}
