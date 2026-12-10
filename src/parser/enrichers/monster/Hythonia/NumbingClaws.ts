import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "If Hythonia's mythic trait is active, she can use the options below as legendary actions for 1
 * hour after using Shed Skin. Numbing Claws. ... must succeed on a DC 18 Constitution saving throw
 * or become paralyzed until the start of her next turn." The heading's hour is when the option can
 * be used, not how long the Paralyzed lasts.
 */
export default class NumbingClaws extends _MonsterFeatureSupport {

  get paralyzedUntilNextTurn(): boolean {
    return (/\bparalyzed until the start of (?:her|his|its) next turn\b/i).test(this.text);
  }

  override get clearAutoEffects(): boolean {
    return this.paralyzedUntilNextTurn;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.paralyzedUntilNextTurn) return [];
    return [
      {
        name: `${this.key}: Paralyzed`,
        statuses: ["Paralyzed"],
        activityTypesMatch: ["save"],
        options: { transfer: false, expiry: "sourceStart" },
      },
    ];
  }

}
