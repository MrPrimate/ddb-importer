import OngoingDamage from "../Generic/OngoingDamage";

/**
 * A failed save poisons the creature for 1 minute, and the fire damage comes at the start of each
 * of its turns while poisoned, not from the breath itself: Ongoing Damage moves it to its own
 * activity. The parser's Poisoned effect, carrying the Wisdom save Disadvantage, is kept.
 */
export default class BrimstoneVapor extends OngoingDamage {

  override get clearAutoEffects(): boolean {
    return false;
  }

}
