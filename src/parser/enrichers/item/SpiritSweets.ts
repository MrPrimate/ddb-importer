import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, activityRoll, specialDuration } from "../data/ActivityShapes";

/**
 * Spirit Sweets (Obojima: Tales from the Tall Grass): a spirit of challenge rating 8 or lower that drinks
 * it is drunk and happy for 1d4 days; poured out, it attracts spirits of challenge rating 2 or lower
 * within 1 mile for 8 hours or until one consumes it. Give to a Spirit targets the spirit and rolls the
 * days (the parse read a day with no count); Pour Out spends the potion for the 8 hours.
 */
export default class SpiritSweets extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Give to a Spirit",
      targetType: "creature",
      activationCondition: "A spirit of challenge rating 8 or lower drinks it and is drunk and happy",
      data: {
        roll: activityRoll({ formula: "1d4", name: "Days" }),
        duration: specialDuration("1d4 days (click Days on the card)"),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Pour Out", {
        activationType: "action",
        charges: "1",
        condition: "Attracts spirits of challenge rating 2 or lower within 1 mile, until one consumes it",
        duration: activityDuration({ units: "hour", value: "8" }),
      }),
    ];
  }

}
