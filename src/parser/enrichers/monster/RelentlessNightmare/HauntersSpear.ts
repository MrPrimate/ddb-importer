import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "the target is cursed by the nightmare if it isn't already. Until this curse ends, finishing a
 * Long Rest doesn't reduce the target's Exhaustion level": the hit applies a Cursed effect that
 * carries the rule. Ending the curse, and keeping the Exhaustion level at a Long Rest, are by hand.
 */
export default class HauntersSpear extends _MonsterFeatureSupport {

  get curses(): boolean {
    return (/\bthe target is cursed by the nightmare\b/i).test(this.text.replace(/\bCurses;cursed\b/gi, "cursed"));
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.curses) return [];
    return [
      {
        name: `${this.key}: Cursed`,
        statuses: ["Cursed"],
        activityTypesMatch: ["attack"],
        options: {
          expiry: null,
          durationSeconds: null,
          description: "Cursed by the nightmare: finishing a Long Rest doesn't reduce its Exhaustion level until the curse ends.",
        },
      },
    ];
  }

}
