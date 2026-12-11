import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * A breath that weakens a creature failing the save until the end of its next turn: Disadvantage on
 * Strength checks and Strength saving throws. Its Strength weapon attacks dealing half damage is by
 * hand, as dnd5e has no outgoing damage multiplier.
 */
export default class DesiccatingBreath extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bis weakened until the end of its next turn\b/i).test(this.text)) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: `${this.key}: Weakened`,
        activityTypesMatch: ["save"],
        options: {
          expiry: "targetEnd",
          description: "Weakened: Disadvantage on Strength checks and Strength saving throws, and its weapon attacks that rely on Strength deal half damage.",
        },
        changes: [
          C.disadvantageAbilityCheckChange("str"),
          C.disadvantageAbilitySaveChange("str"),
        ],
      },
    ];
  }

}
