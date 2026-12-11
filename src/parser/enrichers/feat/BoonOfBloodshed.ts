import DDBEnricherData from "../data/DDBEnricherData";
import { specialActivation } from "../data/ActivityShapes";

export default class BoonOfBloodshed extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Killer's Fortune",
      activationType: "special",
      activationCondition: "An enemy you can see is reduced to 0 Hit Points",
      targetType: "self",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Power from Pain", type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE },
        build: {
          generateActivation: true,
          activationOverride: specialActivation("Once per turn, when you make an attack roll while Bloodied"),
          generateConsumption: false,
          generateDamage: true,
          // the extra damage takes the attack's own type
          damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "@prof", types: DDBEnricherData.allDamageTypes() })],
          noeffect: true,
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Killer's Fortune",
        activityMatch: "Killer's Fortune",
        daeSpecialDurations: ["1Attack"],
        options: { expiry: "sourceEnd" },
        changes: [DDBEnricherData.ChangeHelper.ruleAdvantageChange("attack")],
      },
    ];
  }

}
