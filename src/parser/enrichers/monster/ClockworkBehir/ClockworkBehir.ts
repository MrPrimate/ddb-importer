import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "Any character within 5 feet of the construct can use an action to attempt a DC 14 Dexterity
 * check ... the behir takes 15 bludgeoning damage": a check the characters make, not a save the
 * behir forces.
 */
export default class ClockworkBehir extends _MonsterFeatureSupport {

  get passive(): boolean {
    return (/\bAny character within \d+ feet of the construct can use an action\b/i).test(this.text);
  }

  // the monster parser builds its default activity unless the type says there is none
  override get type(): IDDBActivityType | null {
    return this.passive ? "none" : null;
  }

}
