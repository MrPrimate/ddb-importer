import { NUMBER_MATRIX } from "../../../../config/dictionary/generics/numbers";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** "up to two creatures it can see within range of its telepathy": the save picks that many targets. */
export default class OtherworldlyMelody extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    const word = this.text.match(/\bup to (\w+) creatures it can see within range of its telepathy\b/i)?.[1]?.toLowerCase();
    if (!word) return null;
    const count = (/^\d+$/).test(word) ? word : `${NUMBER_MATRIX.find((entry) => entry.natural === word)?.num ?? ""}`;
    return count
      ? { targetType: "creature", targetCount: count, rangeType: "spec", rangeValue: null, rangeSpecial: "Within range of its telepathy" }
      : null;
  }

}
