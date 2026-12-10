import { NUMBER_MATRIX } from "../../../../config/dictionary/generics/numbers";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** "The iron consul selects up to two allies within 90 feet of it": chosen allies in range, not an area. */
export default class VoiceOfCommand extends _MonsterFeatureSupport {

  get selection(): { count: string; range: string } | null {
    const match = (/\bselects up to (\w+) allies within (\d+) feet\b/i).exec(this.text);
    if (!match) return null;
    const word = match[1].toLowerCase();
    const count = (/^\d+$/).test(word) ? word : `${NUMBER_MATRIX.find((entry) => entry.natural === word)?.num ?? ""}`;
    return { count, range: match[2] };
  }

  override get activity(): IDDBActivityData | null {
    const selection = this.selection;
    if (!selection) return null;
    return {
      targetType: "ally",
      targetCount: selection.count,
      noTemplate: true,
      rangeValue: Number(selection.range),
      rangeType: "ft",
      overrideRange: true,
    };
  }

}
