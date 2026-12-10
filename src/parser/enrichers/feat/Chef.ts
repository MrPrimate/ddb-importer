import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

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
          consumptionOverride: {
            targets: [
              {
                type: "itemUses",
                target: "",
                value: "-@prof",
                scaling: {
                  mode: "",
                  formula: "",
                },
              },
            ],
            scaling: {
              allowed: false,
              max: "",
            },
          },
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
            target: {
              affects: {
                count: "1",
                type: "creature",
              },
            },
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
          uses: {
            spent: null,
            max: "@prof",
            recovery: [
              { period: "lr", type: "recoverAll", formula: undefined },
            ],
          },
        },
      },
    };
  }
}
