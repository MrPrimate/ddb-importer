import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Frightened of the pledgemage for 1 minute, and while frightened this way the target can't take
 * reactions and its speed is halved. The pledgemage's hits against it being critical hits is left to
 * the GM: no effect on the target can tell the pledgemage's attacks from anyone else's.
 */
export default class Demotivate extends _MonsterFeatureSupport {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Demotivate: Frightened",
        statuses: ["Frightened"],
        activityTypesMatch: ["save"],
        options: {
          durationSeconds: this.seconds(this.text),
          description: "Frightened of the pledgemage: it can't take reactions, its speed is halved, and any hit the pledgemage scores against it is a critical hit. It repeats the saving throw at the end of each of its turns, ending the effect on a success.",
        },
        changes: [C.movementMultiplierChange("0.5")],
        midiChanges: [C.midiNoReactionsChange()],
        ac5eChanges: [C.ac5eNoReactionsChange()],
      },
    ];
  }

}
