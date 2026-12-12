import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * The bandit gives itself Advantage on its next attack this turn, and that attack deals extra Poison
 * damage if it hits. The bonus action applies the Advantage to itself; the extra damage is a roll
 * of its own, made once the attack hits.
 */
export default class DeadlyAim extends _MonsterFeatureSupport {

  get extraDamage(): ReturnType<_MonsterFeatureSupport["damageTokens"]>[number] | undefined {
    return this.damageTokens(this.text)[0];
  }

  override get type(): IDDBActivityType {
    return _MonsterFeatureSupport.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      activationType: "bonus",
      noTemplate: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const token = this.extraDamage;
    if (!token) return [];
    return [
      this.extra("Extra Damage", "ddbDeadlyAimDmg1", "damage", {
        generateDamage: true,
        damageParts: [this.damage(token.formula, token.type)],
        allowCritical: true,
        activationOverride: specialActivation("If the attack made with Advantage hits"),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Deadly Aim: Advantage",
        activityTypesMatch: ["utility"],
        options: {
          expiry: "turnEnd",
          description: "Advantage on the next attack roll made this turn. Without DAE or AC5e the effect lasts for every attack this turn.",
        },
        daeSpecialDurations: ["1Attack"],
        changes: [C.ruleAdvantageChange("attack")],
        ac5eChanges: [C.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.attack.advantage")],
      },
    ];
  }

}
