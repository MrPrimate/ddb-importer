import DDBEnricherData from "../data/DDBEnricherData";

/** Advantage on Stealth checks while the caster concentrates; "against creatures that rely on sight" is left to the GM. */
export default class CloakOfShadow extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      targetType: "self",
      overrideTarget: true,
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Cloak of Shadow",
        activityMatch: "Cast",
        options: {
          description: "Advantage on Dexterity (Stealth) checks against creatures that rely on sight.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.advantageSkillChange("ste"),
        ],
      },
    ];
  }

}
