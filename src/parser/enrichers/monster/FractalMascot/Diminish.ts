import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The fractal shrinks one size category, and while Tiny makes attack rolls, Dexterity checks and
 * Dexterity saves with Advantage. The fractal mascot is Small, so one use makes it Tiny. While the
 * Augment effect is on, the GM steps that effect's size value down instead, or removes it at Medium.
 */
export default class Diminish extends _MonsterFeatureSupport {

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
        name: "Diminish: Tiny",
        activityTypesMatch: ["utility"],
        options: {
          description: "Tiny, with Advantage on attack rolls, Dexterity checks and Dexterity saving throws. Used while the Augment effect is on, step that effect's size value down one category instead, or remove it if it is Medium.",
        },
        changes: [
          C.overrideChange("tiny", 20, "system.traits.size"),
          C.advantageAttackChange(),
          C.advantageAbilityCheckChange("dex"),
          C.advantageAbilitySaveChange("dex"),
        ],
      },
    ];
  }

}
