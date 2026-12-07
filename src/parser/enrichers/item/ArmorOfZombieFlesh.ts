import GrimHollowHalvingArmor from "./_GrimHollowHalvingArmor";

/**
 * Armor of Zombie Flesh (Grim Hollow Campaign Guide): AC 14 + Dexterity modifier (DDB's), and
 * while attuned a Reaction halves Necrotic damage you take (rounded down).
 */
export default class ArmorOfZombieFlesh extends GrimHollowHalvingArmor {

  get reactionName(): string {
    return "Halve Necrotic Damage";
  }

  get reactionCondition(): string {
    return "When you take Necrotic damage: halve that Necrotic damage (round down)";
  }

}
