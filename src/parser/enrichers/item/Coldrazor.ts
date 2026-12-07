import GrimHollowStunningWeapon from "./_GrimHollowStunningWeapon";

/**
 * Coldrazor (Grim Hollow Campaign Guide): +3 with an extra 4d6 Cold damage on a hit (DDB's), and
 * it returns after a ranged attack. A single attack that deals more than 20 Cold damage forces a
 * DC 15 Constitution save or the Stunned condition until the end of the target's next turn.
 */
export default class Coldrazor extends GrimHollowStunningWeapon {

  get stunName(): string {
    return "Frozen Stun";
  }

  get stunCondition(): string {
    return "A single attack with Coldrazor deals more than 20 Cold damage";
  }

}
