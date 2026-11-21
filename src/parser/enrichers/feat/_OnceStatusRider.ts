import Generic from "./Generic";

/**
 * Astarion's Book of Hungers feats whose DDB action applies a condition to one creature until the
 * start of your next turn (Love Bites, Putrefy) or outright (Rebuke). The action brings no effect
 * of its own, so the status effect built here on the feat links to the merged action activity.
 * Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class _OnceStatusRider extends Generic {

  get riderActivity(): string {
    return "";
  }

  get riderStatus(): string {
    return "";
  }

  get riderExpiry(): T5eEffectExpiry | null {
    return "sourceStart";
  }

  get riderDescription(): string | null {
    return null;
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: `${this.riderActivity}: ${this.riderStatus}`,
        activityMatch: this.riderActivity,
        statuses: [this.riderStatus],
        options: {
          ...(this.riderExpiry ? { expiry: this.riderExpiry } : {}),
          ...(this.riderDescription ? { description: this.riderDescription } : {}),
        },
      },
    ];
  }

}
