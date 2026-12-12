import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { rangePatch } from "../../data/ActivityShapes";

/**
 * A mark that gives the marker Advantage on its attacks against the target ("The inquisitive has
 * Advantage on attack rolls against a target it has marked", Mark of Tharashk's "While the target
 * is marked in this way, the hunter has Advantage on attack rolls against the target"): a timed
 * Marked effect on the target, on the failed save when the feature has one, else on a one-creature
 * utility. AC5e scopes the Advantage to the marker's token; midi-qol cannot, so it gets nothing.
 * The mark ending early and the hiding and Invisible benefits it denies are a reminder, read from
 * the text.
 */
export default class MarkedTarget extends _MonsterFeatureSupport {

  get grantsAdvantage(): boolean {
    return (/\bmark/i).test(this.text)
      && (/\bhas Advantage on attack rolls against (?:a|the) target\b/i).test(this.text);
  }

  /** "The mark disappears after 1 minute", "The mark lasts for 1 hour" */
  get durationSeconds(): number | null {
    const match = this.text.match(/\bmark (?:disappears after|lasts for) (\d+) (minute|hour)s?\b/i);
    if (!match) return null;
    return Number(match[1]) * (match[2].toLowerCase() === "hour" ? 3600 : 60);
  }

  /** The reminder: the marker's Advantage, then what else the text's mark denies the target. */
  get reminder(): string {
    const text = this.text.replace(/’/g, "'");
    const denies = [
      ...((/\bcan't become hidden from\b/i).test(text) ? ["it can't become hidden from the marker"] : []),
      ...((/\bno benefit from (?:that|the Invisible) condition against\b/i).test(text) ? ["it gains no benefit from being Invisible against the marker"] : []),
    ];
    const ends = [
      ...((/\buntil the target dies\b/i).test(text) ? ["the target dies"] : []),
      ...((/\buses this (?:action|Bonus Action) again\b/i).test(text) ? ["the marker uses this again"] : []),
    ];
    return [
      "Marked: the marker has Advantage on attack rolls against this creature.",
      ...(denies.length > 0 ? [`While marked, ${denies.join(", and ")}.`] : []),
      ...(ends.length > 0 ? [`Ends early if ${ends.join(" or ")}.`] : []),
    ].join(" ");
  }

  /** "marks one creature it can see within 150 feet" */
  get markRange(): string | null {
    return this.text.match(/\bmarks one creature [^.]*?\bwithin (\d+) feet\b/i)?.[1] ?? null;
  }

  override get type(): IDDBActivityType | null {
    if (!this.grantsAdvantage || this.parser.isSave) return null;
    return "utility";
  }

  override get activity(): IDDBActivityData | null {
    if (!this.grantsAdvantage || this.parser.isSave) return null;
    const range = this.markRange;
    return {
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      ...(range ? { rangeOverride: rangePatch({ units: "ft", value: range }) } : {}),
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.grantsAdvantage) return [];
    return [
      {
        name: `${this.key}: Marked`,
        activityTypesMatch: [this.parser.isSave ? "save" : "utility"],
        options: {
          expiry: null,
          durationSeconds: this.durationSeconds,
          description: this.reminder,
        },
        ac5eChanges: [
          _MonsterFeatureSupport.ChangeHelper.ac5eChange(
            "effectOriginTokenId === tokenId",
            20,
            "flags.automated-conditions-5e.grants.attack.advantage",
          ),
        ],
      },
    ];
  }

}
