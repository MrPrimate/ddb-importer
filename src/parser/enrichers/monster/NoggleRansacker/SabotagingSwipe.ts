import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "The armor takes a -1 penalty to the AC it offers. The target can take an action to remove the
 * penalty": the failed save lowers the target's AC until the effect is removed. Whether the target
 * wears armor is by hand, so midi-qol does not run the save on every hit.
 */
export default class SabotagingSwipe extends _MonsterFeatureSupport {

  get penalty(): string | null {
    return this.text.match(/\bThe armor takes a [-−](\d+) penalty to the AC it offers\b/i)?.[1] ?? null;
  }

  override get effects(): IDDBEffectHint[] {
    const penalty = this.penalty;
    if (!penalty) return [];
    return [
      {
        name: `${this.key}: Sabotaged Armor`,
        activityTypesMatch: ["save"],
        options: {
          expiry: null,
          durationSeconds: null,
          description: `The armor's AC is ${penalty} lower until the wearer takes an action to remove the penalty.`,
        },
        changes: [_MonsterFeatureSupport.ChangeHelper.signedAddChange(`-${penalty}`, 20, "system.attributes.ac.bonus")],
      },
    ];
  }

  override async cleanup(): Promise<void> {
    if (!this.penalty) return;
    for (const activity of this.activities) {
      if (activity.type !== "save") continue;
      foundry.utils.setProperty(activity, "midiProperties.otherActivityCompatible", false);
    }
  }

}
