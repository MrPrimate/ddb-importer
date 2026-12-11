import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation } from "../../data/ActivityShapes";

export default class Launch extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Leap",
      activationType: "bonus",
      targetSelf: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Bonus Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          noeffect: true,
          generateConsumption: false,
          generateTarget: false,
          generateRange: false,
          generateActivation: true,
          generateDamage: true,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
          }),
          damageParts: [DDBEnricherData.basicDamagePart({
            customFormula: `1@scale.${this.subclassIdentifier("Steel Hawk")}.launch.die`,
            types: DDBEnricherData.allDamageTypes(),
          })],
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    const uses = this._getUsesWithSpent({
      name: "Launch",
      type: "class",
      max: `@scale.${this.subclassIdentifier("Steel Hawk")}.launch.number`,
    });
    return {
      uses,
      data: {
        flags: {
          ddbimporter: {
            skipScale: true,
          },
        },
      },
    };
  }

}
