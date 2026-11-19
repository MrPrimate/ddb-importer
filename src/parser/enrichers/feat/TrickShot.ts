import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Blackpowder Pistol Expert, the "Trick Shot" DDB action. DDB gives it the pistol's
 * 2d4 as damage with no attack roll; the reaction is a ranged attack made with the pistol itself,
 * so it is a reaction trigger with the attack rolled from the weapon.
 */
export default class TrickShot extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      activationCondition: "Immediately after a creature within 5 feet of you moves: a ranged attack with a Blackpowder Pistol",
      targetType: "creature",
    };
  }

}
