import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A Medium or smaller target hit by the pinion is pinned beneath it and restrained, until it frees
 * itself with the escape check at the start of its turn. The size limit is by hand.
 */
export default class Pinion extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bis pinned beneath\b[^.]*\brestrained\b/i).test(this.text)) return [];
    return [
      {
        name: "Pinion: Restrained",
        statuses: ["Restrained"],
        activityTypesMatch: ["attack"],
        options: {
          description: "Pinned beneath the golem's pinion and restrained. It frees itself with a successful escape check at the start of its turn.",
        },
      },
    ];
  }

}
