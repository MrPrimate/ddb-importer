import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * Elkhorn gives himself Advantage on his next attack this turn against a creature within 5 feet,
 * and that attack deals extra damage of the weapon's type if it hits. The bonus action applies the
 * Advantage to himself; the extra damage is a roll of its own, typed for his dagger or longsword.
 */
export default class Feint extends _MonsterFeatureSupport {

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

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const dice = this.text.match(/extra \d+ \((\d+)d(\d+)\) damage of the weapon's type/i);
    if (!dice) return [];
    return [
      this.extra("Extra Damage", "ddbFeintExtraDmg", "damage", {
        generateDamage: true,
        damageParts: [_MonsterFeatureSupport.basicDamagePart({
          number: Number(dice[1]), denomination: Number(dice[2]), types: ["piercing", "slashing"], scalingMode: "none",
        })],
        allowCritical: true,
        activationOverride: specialActivation("If the attack made with Advantage hits: the weapon's damage type"),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Feint: Advantage",
        activityTypesMatch: ["utility"],
        options: {
          expiry: "turnEnd",
          description: "Advantage on the next attack roll made this turn against the feinted creature. Without DAE or AC5e the effect lasts for every attack this turn.",
        },
        daeSpecialDurations: ["1Attack"],
        changes: [C.ruleAdvantageChange("attack")],
        ac5eChanges: [C.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.attack.advantage")],
      },
    ];
  }

}
