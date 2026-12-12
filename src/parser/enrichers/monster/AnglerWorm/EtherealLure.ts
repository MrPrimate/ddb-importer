import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Ethereal Lure: the charm lasts "until the start of its next turn", the charmed creature's, not the
 * worm's (the orb's own light is what ends on the worm's turn). The save is rolled when a creature
 * starts its turn within 60 feet of the orb and can see it; dashing toward the light and the repeat
 * save before damaging terrain are by hand.
 */
export default class EtherealLure extends _MonsterFeatureSupport {

  get charmsToTargetStart(): boolean {
    return (/\bbe charmed until the start of its next turn\b/i).test(this.text);
  }

  override get clearAutoEffects(): boolean {
    return this.charmsToTargetStart;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.charmsToTargetStart) return [];
    return [
      {
        name: "Charmed",
        statuses: ["Charmed"],
        activityTypesMatch: ["save"],
        options: {
          expiry: "targetStart",
          description: "Must take the Dash action and move toward the light by the most direct route, trying to get within 5 feet of it.",
        },
      },
    ];
  }

}
