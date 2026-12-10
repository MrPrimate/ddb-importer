import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "If damage reduces Don-Jon to 0 hit points, he drops to 1 hit point instead and gains advantage
 * on attack rolls until the end of his next turn": the hit points are set by hand, the advantage is
 * an effect on himself.
 */
export default class NotDeadYet extends _MonsterFeatureSupport {

  get applies(): boolean {
    return (/\bgains advantage on attack rolls until the end of his next turn\b/i).test(this.text);
  }

  override get activity(): IDDBActivityData | null {
    return this.applies ? { targetType: "self", rangeSelf: true } : null;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.applies) return [];
    return [
      {
        name: "Not Dead Yet",
        changes: [_MonsterFeatureSupport.ChangeHelper.ruleAdvantageChange("attack")],
        options: {
          expiry: "sourceEnd",
          description: "Advantage on attack rolls until the end of his next turn.",
        },
      },
    ];
  }

}
