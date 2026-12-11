import DDBEnricherData from "../data/DDBEnricherData";
import { activityConsumption, itemUsesTarget, limitedUses, rangePatch, targetPatch } from "../data/ActivityShapes";

export default class Chef extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Replenishing Meal",
      targetType: "creature",
      activationType: "shortRest",
      activationCondition: "As part of a short rest",
      data: {
        healing: DDBEnricherData.basicDamagePart({
          number: 1,
          denomination: 8,
          type: "healing",
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Create Bolstering Treats",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          consumptionOverride: activityConsumption({ targets: [itemUsesTarget("-@prof")] }),
        },
      },
      {
        init: {
          name: "Eat Treat",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateHealing: true,
          generateTarget: true,
          generateRange: true,
          generateConsumption: true,
          healingPart: DDBEnricherData.basicDamagePart({
            customFormula: "@prof",
            type: "temphp",
          }),
        },
        overrides: {
          addItemConsume: true,
          useActivitySnippet: { section: "Bolstering Treats" },
          data: {
            target: targetPatch({
              type: "creature",
              count: "1",
            }),
            range: rangePatch({ units: "touch" }),
          },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      retainOriginalConsumption: true,
      retainUseSpent: true,
      data: {
        system: {
          uses: limitedUses({
            max: "@prof",
            spent: null,
            period: "lr",
          }),
        },
      },
    };
  }
}
