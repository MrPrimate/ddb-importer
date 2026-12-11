import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A creature that fails the save is weakened until the start of Tanazir's next turn: Disadvantage
 * on Strength attack rolls, Strength checks and Strength saving throws.
 */
export default class DiminutionBreath extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bweakened\b/i).test(this.text)) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Diminution Breath: Weakened",
        activityTypesMatch: ["save"],
        options: {
          expiry: "sourceStart",
          description: "Weakened: Disadvantage on attack rolls, ability checks and saving throws that rely on Strength.",
        },
        changes: [
          C.disadvantageAbilityAttackChange("str"),
          C.disadvantageAbilityCheckChange("str"),
          C.disadvantageAbilitySaveChange("str"),
        ],
      },
    ];
  }

}
