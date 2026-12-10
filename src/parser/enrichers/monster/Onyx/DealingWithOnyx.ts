import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "If the attack would deal 10 or more damage, Onyx has disadvantage on attack rolls until the end
 * of her next turn": a rule for the GM, not 10 damage.
 */
export default class DealingWithOnyx extends _MonsterFeatureSupport {

  get passive(): boolean {
    return (/\bcannot be overcome or killed by combat\b/i).test(this.text);
  }

  // the monster parser builds its default activity unless the type says there is none
  override get type(): IDDBActivityType | null {
    return this.passive ? "none" : null;
  }

}
