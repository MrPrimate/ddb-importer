import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "The skitterwidget imposes disadvantage on one attack roll made against a kiddywidget it can see
 * within 5 feet of it": a reaction on the one creature it protects, not an area around it. The
 * Disadvantage on the attacker's roll is applied by hand.
 */
export default class GoodParent extends _MonsterFeatureSupport {

  get range(): number | null {
    const match = (/\bimposes disadvantage on one attack roll made against an? [\w' -]+? it can see within (\d+) feet of it\b/i).exec(this.text);
    return match ? Number(match[1]) : null;
  }

  override get activity(): IDDBActivityData | null {
    const range = this.range;
    if (!range) return null;
    return {
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      rangeValue: range,
      rangeType: "ft",
      overrideRange: true,
    };
  }

}
