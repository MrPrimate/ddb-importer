import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The wings give no standing fly speed: the caster flies as a bonus action and must land at the end
 * of that movement, or glides as a reaction when falling, so both are slot-free activities that
 * describe the movement. The cast's effect carries the falling damage immunity (dnd5e 6.1) and an
 * AC5e opt-in for Athletics checks made to jump. The tripled jump distance stays text, as dnd5e
 * derives the jump distance after effects apply.
 */
export default class FeatheredReach extends DDBEnricherData {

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

  static movement(name: string, type: "bonus" | "reaction", condition: string): IDDBAdditionalActivity {
    return {
      init: {
        name,
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      },
      build: {
        generateConsumption: false,
        noSpellslot: true,
        noeffect: true,
        generateDuration: true,
        durationOverride: { units: "inst", concentration: false },
        generateActivation: true,
        activationOverride: { type, value: 1, condition },
        generateTarget: true,
        targetOverride: {
          override: true,
          affects: { type: "self" },
          template: {},
        },
        generateRange: true,
        rangeOverride: { override: true, units: "self" },
      },
      overrides: {
        noConsumeTargets: true,
        noSpellslot: true,
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      FeatheredReach.movement("Wing Flight", "bonus", "Fly up to twice your speed, landing when the movement ends"),
      FeatheredReach.movement("Glide", "reaction", "When you fall: fly up to your speed in any direction and choose where you land"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Feathered Reach",
        activityMatch: "Cast",
        options: {
          description: "As a bonus action, fly up to twice your speed, landing when the movement ends. Once on your turn, leap upward half your speed. As a reaction when falling, glide up to your speed and choose where you land. No falling damage. Advantage on Strength (Athletics) checks to jump, no running start needed, and triple your jump distance. Your hands must be free of shields and heavy weapons, and you cannot be encumbered.",
        },
        changes: DDBEnricherData.ChangeHelper.fallingDamageChanges("You have Immunity to falling damage."),
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; name=Feathered Reach: Jump; description=Advantage on Athletics checks to make a long or high jump; skill.ath",
            20,
            "flags.automated-conditions-5e.check.advantage",
          ),
        ],
      },
    ];
  }

}
