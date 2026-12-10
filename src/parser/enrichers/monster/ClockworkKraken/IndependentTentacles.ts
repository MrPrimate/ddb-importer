import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** "A tentacle is destroyed if it takes more than 20 damage": a passive trait, not 20 damage. */
export default class IndependentTentacles extends _MonsterFeatureSupport {

  get passive(): boolean {
    return (/\btentacle is destroyed if it takes more than\b/i).test(this.text);
  }

  // the monster parser builds its default activity unless the type says there is none
  override get type(): IDDBActivityType | null {
    return this.passive ? "none" : null;
  }

}
