import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The fractal grows one size category, up to Huge, and has Advantage on Strength checks and saves
 * while Medium or bigger. The fractal mascot is Small, so one use makes it Medium; the effect
 * carries that step, and later steps are made by editing its size value.
 */
export default class Augment extends _MonsterFeatureSupport {

  override get type(): IDDBActivityType {
    return _MonsterFeatureSupport.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      noTemplate: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Augment: Medium",
        activityTypesMatch: ["utility"],
        options: {
          description: "Medium, with Advantage on Strength checks and Strength saving throws. Each further use grows it one more size category, up to Huge: change this effect's size value to match. Diminish steps that value back down, and removes this effect once it is Medium.",
        },
        changes: [
          C.overrideChange("med", 20, "system.traits.size"),
          C.advantageAbilityCheckChange("str"),
          C.advantageAbilitySaveChange("str"),
        ],
      },
    ];
  }

}
