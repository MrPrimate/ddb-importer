import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * The 2014 solar's Slaying Longbow: "If the target is a creature that has 100 hit points or fewer,
 * it must succeed on a DC 15 Constitution saving throw or die." The parser builds the save beside
 * the attack with nothing on a failure; as with Consume Life, the failed save applies Dead. The hit
 * point limit is the GM's to check before rolling the save.
 */
export default class SlayingLongbow extends _MonsterFeatureSupport {

  /** The sentence with the save that kills, or null. */
  get slaying(): string | null {
    return this.sentences(this.text).find((part) => (/\bsaving throw or die\b/i).test(part)) ?? null;
  }

  override get effects(): IDDBEffectHint[] {
    const slaying = this.slaying;
    if (!slaying || !this.save()) return [];
    return [
      {
        name: `${this.key}: Slain`,
        activityTypesMatch: ["save"],
        statuses: ["Dead"],
        options: { transfer: false, expiry: null, durationSeconds: null, description: `<p>${slaying}</p>` },
      },
    ];
  }

}
