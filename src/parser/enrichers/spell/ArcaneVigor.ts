import DDBEnricherData from "../data/DDBEnricherData";
import { activityConsumption, hitDiceTarget } from "../data/ActivityShapes";

export default class ArcaneVigor extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast Spell",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities = [4, 6, 8, 10, 12]
      .map((die) => {
        return {
          init: {
            name: `Spend spells level HD (d${die})`,
            type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
          },
          build: {
            generateDamage: false,
            generateHealing: true,
            generateRange: true,
            generateConsumption: true,
            healingPart: DDBEnricherData.basicDamagePart({
              number: 2,
              denomination: die,
              bonus: "@mod",
              type: "healing",
              scalingMode: "whole",
              scalingNumber: 1,
            }),
            consumptionOverride: activityConsumption({
              targets: [hitDiceTarget(`d${die}`, 2, { scalingMode: "amount", scalingFormula: "1" })],
              scaling: "@item.level",
              spellSlot: false,
            }),
          },
        };
      });

    return activities;
  }

}
