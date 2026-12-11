import { NUMBER_MATRIX } from "../../../../config/dictionary/generics/numbers";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * An activity that picks its targets by count and range ("targets up to eight creatures within 100
 * feet of it", "picks up to three allied goblinoids within 60 feet"): the parser reads neither, so
 * the activity is given them, and an area the parser read from the range is dropped, since the
 * targets are chosen. Allies when the text says so. What the targets gain is by hand.
 */
export default class UpToTargets extends _MonsterFeatureSupport {

  get selection(): { count: string; type: string; range: string } | null {
    // "influences the mind of up to two creatures it can see within 60 feet" names its targets by count
    // without "targets", so a bare "up to N creatures ... within X feet" in the same sentence is the fallback.
    // "targets one or two creatures that it can see within 60 feet" is the same choice.
    const match = (/\b(?:targets|picks|chooses) (?:up to|one or) (\w+) ([\w ]+?) within (\d+) feet\b/i).exec(this.text)
      ?? (/\bup to (\w+) (creatures)\b[^.]*?\bwithin (\d+) feet\b/i).exec(this.text);
    if (!match) return null;
    const word = match[1].toLowerCase();
    const count = (/^\d+$/).test(word) ? word : `${NUMBER_MATRIX.find((entry) => entry.natural === word)?.num ?? ""}`;
    if (!count) return null;
    return { count, type: (/\ball(?:ied|ies)\b/i).test(match[2]) ? "ally" : "creature", range: match[3] };
  }

  override get activity(): IDDBActivityData | null {
    const selection = this.selection;
    if (!selection) return null;
    return {
      targetType: selection.type,
      targetCount: selection.count,
      noTemplate: true,
      rangeValue: Number(selection.range),
      rangeType: "ft",
      overrideRange: true,
    };
  }

}
