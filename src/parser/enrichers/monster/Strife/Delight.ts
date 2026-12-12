import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { selfRange, selfTarget, specialActivation } from "../../data/ActivityShapes";

/**
 * Delight: when a creature within 30 feet takes psychic damage, the strife picks 5 temporary hit
 * points or Advantage on its next attack roll before the end of its next turn, one activity each.
 */
export default class Delight extends _MonsterFeatureSupport {

  static TRIGGER = "A creature within 30 feet of the strife takes psychic damage";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Temporary Hit Points",
      data: {
        activation: specialActivation(Delight.TRIGGER),
        range: selfRange(),
        target: selfTarget(),
        healing: this.damage("5", "temphp"),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const advantage = this.extra("Advantage", "ddbDelightAdvant", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
      activationOverride: specialActivation(Delight.TRIGGER),
      targetOverride: selfTarget(),
      rangeOverride: selfRange(),
    });
    // choosing Advantage applies the one-attack effect
    return [{ ...advantage, overrides: { ...advantage.overrides, noeffect: false } }];
  }

  override get effects(): IDDBEffectHint[] {
    const C = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Delight: Advantage",
        activityMatch: "Advantage",
        options: { expiry: "sourceEnd", description: "Advantage on the next attack roll made before the end of the strife's next turn." },
        daeSpecialDurations: ["1Attack"],
        changes: [C.ruleAdvantageChange("attack")],
        ac5eChanges: [C.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.attack.advantage")],
      },
    ];
  }

}
