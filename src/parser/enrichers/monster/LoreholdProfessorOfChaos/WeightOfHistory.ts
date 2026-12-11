import { NUMBER_MATRIX } from "../../../../config/dictionary/generics/numbers";
import OngoingDamage from "../Generic/OngoingDamage";

/**
 * Up to six chosen creatures within 30 feet save or are restrained for 1 minute, taking the Force
 * damage at the start of each of their turns until a repeat save succeeds. Their speed is halved
 * rather than reduced to 0, which the Restrained status cannot express: the GM moves them by hand.
 */
export default class WeightOfHistory extends OngoingDamage {

  get selection(): { count: string; range: number } | null {
    const match = this.text.match(/\bup to (\w+) creatures\b[^.]*?\bwithin (\d+) feet\b/i);
    if (!match) return null;
    const word = match[1].toLowerCase();
    const count = (/^\d+$/).test(word) ? word : `${NUMBER_MATRIX.find((entry) => entry.natural === word)?.num ?? ""}`;
    return count ? { count, range: Number(match[2]) } : null;
  }

  override get activity(): IDDBActivityData | null {
    const selection = this.selection;
    if (!selection || !this.split) return null;
    return {
      targetType: "creature",
      targetCount: selection.count,
      targetChoice: true,
      noTemplate: true,
      rangeValue: selection.range,
      rangeType: "ft",
      overrideRange: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.split) return [];
    return [
      {
        name: "Weight of History: Restrained",
        statuses: ["Restrained"],
        activityTypesMatch: ["save"],
        options: {
          durationSeconds: this.seconds(this.text),
          description: "Restrained, but its speed is halved instead of being reduced to 0. It takes Weight of History's Force damage at the start of each of its turns, and repeats the saving throw at the end of each of its turns, ending the effect on a success.",
        },
      },
    ];
  }

}
