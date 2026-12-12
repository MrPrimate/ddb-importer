import OngoingDamage from "../Generic/OngoingDamage";

/**
 * A failed save frightens the creature, and the phantom deals its psychic damage at the start of
 * each of the frightened creature's turns: the save itself deals nothing, so it keeps only the
 * parser's Frightened effect and the psychic is the Ongoing Damage activity.
 */
export default class PhantomDeathwolf extends OngoingDamage {

  override get clearAutoEffects(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.split) return null;
    return { primaryOnly: true, removeDamageParts: true };
  }

}
