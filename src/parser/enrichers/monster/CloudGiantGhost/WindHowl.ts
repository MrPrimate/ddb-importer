import { NUMBER_MATRIX } from "../../../../config/dictionary/generics/numbers";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "This wind engulfs up to three creatures of the ghost's choice that it can see within 60 feet of
 * it": a save on up to three chosen creatures in range, not on everything in a 60-foot radius. The
 * pull toward the ghost is by hand.
 */
export default class WindHowl extends _MonsterFeatureSupport {

  get chosen(): { count: number; range: number } | null {
    const words = NUMBER_MATRIX.filter((entry) => !entry.natural.includes(" ") && entry.natural !== "a");
    const match = new RegExp(`\\bengulfs up to (${words.map((entry) => entry.natural).join("|")}) creatures of the [\\w' -]+? choice that it can see within (\\d+) feet\\b`, "i").exec(this.text);
    const count = match ? words.find((entry) => entry.natural === match[1].toLowerCase())?.num : undefined;
    return match && count ? { count, range: Number(match[2]) } : null;
  }

  override get activity(): IDDBActivityData | null {
    const chosen = this.chosen;
    if (!chosen) return null;
    return {
      targetType: "creature",
      targetCount: `${chosen.count}`,
      noTemplate: true,
      rangeValue: chosen.range,
      rangeType: "ft",
      overrideRange: true,
    };
  }

}
