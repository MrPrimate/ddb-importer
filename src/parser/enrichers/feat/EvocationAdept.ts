import DDBEnricherData from "../data/DDBEnricherData";
import { specialActivation } from "../data/ActivityShapes";

/**
 * Arcana Unleashed general feat. Fueled Evocation rolls up to two unexpended Hit Dice and adds
 * them to one damage roll of an Evocation spell. One activity per hit die size:
 * the scaling prompt (1 or 2) is the number of hit dice spent, the roll is the dice spent
 * (`@consumed.hd`), and the damage type is picked from the full list when rolled.
 */
export default class EvocationAdept extends DDBEnricherData {

  // the roll joins the spell's own damage, so the range is the caster's, as the official feat has it
  static get SELF_RANGE(): I5eActivityRange {
    return { override: true, value: null, units: "self" };
  }

  static ACTIVATION_CONDITION = "Once per turn when you cast an Evocation spell and deal damage: add the roll to one of its damage rolls";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return false;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  static hitDiceConsumption(size: "smallest" | "largest"): I5eConsumptionTarget[] {
    return [{ type: "hitDice", target: size, value: "1", scaling: { mode: "amount", formula: "" } }];
  }

  // the dice actually spent: a "largest" spend falls back to a smaller die once the largest run out
  static hitDiceDamage(_size: "smallest" | "largest"): I5eDamagePart {
    return DDBEnricherData.basicDamagePart({
      customFormula: "@consumed.hd",
      types: DDBEnricherData.allDamageTypes(),
      scalingMode: "none",
    });
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Fueled Evocation (Smallest Hit Die)",
      targetType: "creature",
      activationType: "special",
      activationCondition: EvocationAdept.ACTIVATION_CONDITION,
      noConsumeTargets: true,
      additionalConsumptionTargets: EvocationAdept.hitDiceConsumption("smallest"),
      addConsumptionScalingMax: "2",
      noTemplate: true,
      removeDamageParts: true,
      damageParts: [EvocationAdept.hitDiceDamage("smallest")],
      data: {
        range: EvocationAdept.SELF_RANGE,
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Fueled Evocation (Largest Hit Die)",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateDamage: true,
          generateActivation: true,
          generateConsumption: true,
          generateTarget: true,
          activationOverride: specialActivation(EvocationAdept.ACTIVATION_CONDITION),
          damageParts: [EvocationAdept.hitDiceDamage("largest")],
          consumptionOverride: {
            scaling: { allowed: true, max: "2" },
            targets: EvocationAdept.hitDiceConsumption("largest"),
          },
        },
        overrides: {
          targetType: "creature",
          noTemplate: true,
          data: {
            range: EvocationAdept.SELF_RANGE,
          },
        },
      },
    ];
  }

}
