import { NUMBER_MATRIX } from "../../../../config/dictionary/generics/numbers";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * "Creates four spears of magical force. Each spear hits a creature of the greatwyrm's choice it can
 * see within 120 feet": one damage roll for each spear's target, so the activity targets that many
 * chosen creatures. Two spears on one creature is that creature taking the roll twice, by hand.
 */
export default class ArcaneSpear extends _MonsterFeatureSupport {

  get spears(): { count: string; range: number } | null {
    const count = this.text.match(/\bcreates (\w+) spears\b/i)?.[1]?.toLowerCase();
    const range = this.text.match(/\bwithin (\d+) feet\b/i)?.[1];
    if (!count || !range) return null;
    const number = (/^\d+$/).test(count) ? count : `${NUMBER_MATRIX.find((entry) => entry.natural === count)?.num ?? ""}`;
    return number ? { count: number, range: Number(range) } : null;
  }

  override get activity(): IDDBActivityData | null {
    const spears = this.spears;
    if (!spears) return null;
    return {
      targetType: "creature",
      targetCount: spears.count,
      targetChoice: true,
      noTemplate: true,
      rangeValue: spears.range,
      rangeType: "ft",
      overrideRange: true,
    };
  }

}
