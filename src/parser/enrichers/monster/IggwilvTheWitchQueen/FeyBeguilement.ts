import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A failed save leaves the target possessed by a fey spirit that obeys Iggwilv. Unlike a ghost's
 * possession the text names no condition, so the effect carries none.
 */
export default class FeyBeguilement extends _MonsterFeatureSupport {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Fey Beguilement: Possessed",
        activityTypesMatch: ["save"],
        options: {
          description: "Possessed by a fey spirit: the target must obey Iggwilv's commands. It repeats the saving throw at the end of each of its turns, banishing the spirit and ending the effect on a success.",
        },
      },
    ];
  }

}
