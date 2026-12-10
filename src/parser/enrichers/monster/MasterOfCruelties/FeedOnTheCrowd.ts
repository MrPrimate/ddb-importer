import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A death nearby gives the master temporary hit points and advantage on attack rolls, ability
 * checks and saving throws until the end of its next turn. The parser's temporary hit points stay;
 * the advantage is an effect the same use applies to the master.
 */
export default class FeedOnTheCrowd extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\badvantage on all attack rolls, ability checks, and saving throws until the end of its next turn\b/i).test(this.text)) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: `${this.key}: Advantage`,
        changes: (["attack", "check", "save"] as const).map((category) => C.ruleAdvantageChange(category)),
        options: { expiry: "sourceEnd", description: "Advantage on attack rolls, ability checks and saving throws until the end of the master's next turn." },
      },
    ];
  }

}
