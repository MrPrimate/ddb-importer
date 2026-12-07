import GrimHollowHalvingArmor from "./_GrimHollowHalvingArmor";

/**
 * Second Skin (Grim Hollow Campaign Guide): AC 14 + Dexterity modifier (DDB's), Disadvantage on
 * Charisma checks to interact with lycanthropes (DDB's), and while attuned a Reaction halves
 * Bludgeoning, Piercing or Slashing damage from a source that is not silver (rounded down).
 */
export default class SecondSkin extends GrimHollowHalvingArmor {

  get reactionName(): string {
    return "Halve Damage";
  }

  get reactionCondition(): string {
    return "When you take Bludgeoning, Piercing, or Slashing damage from a source that is not silver: halve the damage (round down)";
  }

}
