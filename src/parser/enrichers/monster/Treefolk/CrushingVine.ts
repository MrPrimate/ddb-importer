import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A hit grapples the creature, which is also restrained while grappled; the parser's effect carries
 * only the grapple. Ending the restraint when the grapple ends is by hand.
 */
export default class CrushingVine extends _MonsterFeatureSupport {

  get restrains(): boolean {
    return (/\bhas the grappled condition\b[^.]*\.\s*While grappled\b[^.]*\bhas the restrained condition\b/i).test(this.text);
  }

  override get clearAutoEffects(): boolean {
    return this.restrains;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.restrains) return [];
    return [
      {
        name: "Crushing Vine: Grappled",
        activityTypesMatch: ["attack"],
        statuses: ["Grappled", "Restrained"],
        options: { expiry: null, durationSeconds: null, description: "Grappled, and restrained while grappled." },
      },
    ];
  }

}
