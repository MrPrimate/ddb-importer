import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation } from "../../data/ActivityShapes";

export default class BalmOfTheSummerCourt extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      addScalingMode: "amount",
      addItemConsume: true,
      addScalingFormula: "1",
      data: {
        consumption: {
          scaling: {
            allowed: true,
            max: `@classes.${this.classIdentifier("Druid")}.levels`,
          },
        },
        healing: DDBEnricherData.basicDamagePart({
          number: 1,
          denomination: 6,
          types: ["healing"],
          scalingMode: "whole",
          scalingFormula: "1",
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Temp HP",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateConsumption: false,
          generateTarget: true,
          generateRange: false,
          generateActivation: true,
          generateDamage: false,
          generateHealing: true,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
          }),
          healingPart: DDBEnricherData.basicDamagePart({
            customFormula: "@scaling",
            type: "tempHP",
          }),
        },
        overrides: {
          data: {
            consumption: {
              scaling: {
                allowed: true,
                max: `@classes.${this.classIdentifier("Druid")}.levels`,
              },
              spellSlot: true,
              targets: [],
            },
          },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    const uses = this._getUsesWithSpent({
      type: "class",
      name: "Balm of the Summer Court",
      max: `@classes.${this.classIdentifier("Druid")}.levels`,
      period: "lr",
    });

    return {
      retainOriginalConsumption: true,
      data: {
        system: {
          uses,
        },
      },
    };
  }

}

