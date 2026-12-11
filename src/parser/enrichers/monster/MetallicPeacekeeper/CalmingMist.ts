import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A creature failing the save is charmed for 1 minute, and while charmed this way is incapacitated
 * with a speed of 0.
 */
export default class CalmingMist extends _MonsterFeatureSupport {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Calming Mist: Charmed",
        statuses: ["Charmed", "Incapacitated"],
        activityTypesMatch: ["save"],
        options: {
          durationSeconds: this.seconds(this.text),
          description: "Charmed by the construct: incapacitated, with a speed of 0.",
        },
        changes: [_MonsterFeatureSupport.ChangeHelper.movementMultiplierChange("0")],
      },
    ];
  }

}
