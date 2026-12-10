import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "The charmed condition ends for the creature after 1 hour, if it takes any damage, ...": the
 * hour is the Charmed's duration, which the shared reader does not take from "ends ... after". The
 * other endings are by hand.
 */
export default class EnthrallingPerformance extends _MonsterFeatureSupport {

  get charmSeconds(): number | null {
    const match = (/\bcharm(?:ed condition)?\b[^.]*?\bends?\b[^.]*?\bafter (\d+|an?|one) (minute|hour)s?\b/i).exec(this.text);
    if (!match) return null;
    return (Number(match[1]) || 1) * (match[2].toLowerCase() === "hour" ? 3600 : 60);
  }

  override get clearAutoEffects(): boolean {
    return this.charmSeconds !== null;
  }

  override get effects(): IDDBEffectHint[] {
    const seconds = this.charmSeconds;
    if (!seconds) return [];
    return [
      {
        name: `${this.key}: Charmed`,
        statuses: ["Charmed"],
        activityTypesMatch: ["save"],
        options: { transfer: false, durationSeconds: seconds },
      },
    ];
  }

}
