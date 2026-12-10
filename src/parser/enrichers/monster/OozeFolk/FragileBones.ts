import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** "For each 5 damage it takes, the ooze-folk's walking speed is reduced by 5 feet": a passive trait, not 5 damage. */
export default class FragileBones extends _MonsterFeatureSupport {

  get passive(): boolean {
    return (/\bwalking speed is reduced by\b/i).test(this.text);
  }

  // the monster parser builds its default activity unless the type says there is none
  override get type(): IDDBActivityType | null {
    return this.passive ? "none" : null;
  }

}
