import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** Enervating Blast: a hit gives Disadvantage on Strength and Dexterity checks until the end of the target's next turn. */
export default class EnervatingBlast extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bdisadvantage on Strength and Dexterity checks until the end of its next turn\b/i).test(this.text)) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Enervated",
        activityTypesMatch: ["attack"],
        options: { expiry: "targetEnd" },
        changes: [C.disadvantageAbilityCheckChange("str"), C.disadvantageAbilityCheckChange("dex")],
      },
    ];
  }

}
