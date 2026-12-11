import DDBEnricherData from "../../data/DDBEnricherData";
import { activityRoll, limitedUses } from "../../data/ActivityShapes";

/** Path of the Experiment Monstrosity serum: once per turn, add your Rage Damage bonus to a missed Strength attack roll. */
export default class MonstrosityAttackRollBonus extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      activationType: "special",
      activationCondition: "Once per turn, you miss with an attack roll that relies on Strength",
      addItemConsume: true,
      data: {
        roll: activityRoll({ formula: `@scale.${this.classIdentifier("Barbarian")}.rage-damage`, name: "Attack Roll Bonus" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({ max: "1", spent: null, period: "turn" }),
    };
  }

}
