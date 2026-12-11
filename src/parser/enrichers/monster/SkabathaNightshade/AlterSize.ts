import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Skabatha shrinks herself to Tiny until she returns to her normal size: Advantage on Dexterity
 * (Stealth) checks, Disadvantage on Strength checks and saving throws, and a Claw that deals only
 * Poison damage (by hand). The bonus action is a self utility toggling that effect; the Claw's
 * Tiny damage is not a roll of this feature.
 */
export default class AlterSize extends _MonsterFeatureSupport {

  override get type(): IDDBActivityType {
    return _MonsterFeatureSupport.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      noTemplate: true,
      removeDamageParts: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Alter Size: Tiny",
        activityTypesMatch: ["utility"],
        options: {
          description: "Tiny, until Skabatha uses Alter Size again to return to her normal size. Her Claw deals 2 (1d4) Poison damage while she is Tiny.",
        },
        changes: [
          C.overrideChange("tiny", 20, "system.traits.size"),
          C.advantageSkillChange("ste"),
          C.disadvantageAbilityCheckChange("str"),
          C.disadvantageAbilitySaveChange("str"),
        ],
      },
    ];
  }

}
