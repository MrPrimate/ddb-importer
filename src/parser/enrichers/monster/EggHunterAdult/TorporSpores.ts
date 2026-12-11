import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Poisoned for 1 minute, and while poisoned this way the creature can take an action or a bonus
 * action on its turn but not both, and can't take reactions. The action limit is by hand.
 */
export default class TorporSpores extends _MonsterFeatureSupport {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Torpor Spores: Poisoned",
        statuses: ["Poisoned"],
        activityTypesMatch: ["save"],
        options: {
          durationSeconds: this.seconds(this.text),
          description: "Poisoned: it can take either an action or a bonus action on its turn, not both, and can't take reactions. It repeats the saving throw at the end of each of its turns, ending the effect on a success.",
        },
        midiChanges: [C.midiNoReactionsChange()],
        ac5eChanges: [C.ac5eNoReactionsChange()],
      },
    ];
  }

}
