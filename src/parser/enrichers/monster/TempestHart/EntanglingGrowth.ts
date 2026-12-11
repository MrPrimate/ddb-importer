import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A failed save leaves the attacker grappled by the beanstalks and restrained while grappled; the
 * parser's effect carries only the restraint. Halving the damage to the hart is by hand.
 */
export default class EntanglingGrowth extends _MonsterFeatureSupport {

  get grapples(): boolean {
    return (/\bOn a failed save\b[^.]*\bgrappled condition\b[^.]*\brestrained condition\b[^.]*\bgrappled\b/i).test(this.text);
  }

  override get clearAutoEffects(): boolean {
    return this.grapples;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.grapples) return [];
    return [
      {
        name: "Entangling Growth: Grappled",
        activityTypesMatch: ["save"],
        statuses: ["Grappled", "Restrained"],
        options: { expiry: null, durationSeconds: 60, description: "Grappled by the beanstalks, and restrained while grappled. The beanstalks vanish after 1 minute." },
      },
    ];
  }

}
