import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A creature failing the save, until the end of its next turn, has disadvantage on its attack rolls,
 * can't take reactions, and has its speed halved.
 */
export default class VirulentSorrow extends _MonsterFeatureSupport {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    if (!(/\bdisadvantage on its attack rolls, it can't take reactions, and its speed is halved\b/i).test(this.text)) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Virulent Sorrow",
        activityTypesMatch: ["save"],
        options: {
          expiry: "targetEnd",
          description: "Disadvantage on attack rolls, no reactions, and half speed until the end of its next turn.",
        },
        changes: [C.disadvantageAttackChange(), C.movementMultiplierChange("0.5")],
        midiChanges: [C.midiNoReactionsChange()],
        ac5eChanges: [C.ac5eNoReactionsChange()],
      },
    ];
  }

}
