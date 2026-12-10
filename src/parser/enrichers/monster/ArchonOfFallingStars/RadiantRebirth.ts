import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "... or the creature takes 13 (3d8) radiant damage and is blinded until the start of the archon's
 * turn": the shared next-turn reader needs "next turn", so the Blinded is given its expiry here.
 */
export default class RadiantRebirth extends _MonsterFeatureSupport {

  get blindedUntilTurn(): boolean {
    return (/\bblinded until the start of the [\w' -]+?'s turn\b/i).test(this.text);
  }

  override get clearAutoEffects(): boolean {
    return this.blindedUntilTurn;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.blindedUntilTurn) return [];
    return [
      {
        name: `${this.key}: Blinded`,
        statuses: ["Blinded"],
        activityTypesMatch: ["save"],
        options: { transfer: false, expiry: "sourceStart" },
      },
    ];
  }

}
