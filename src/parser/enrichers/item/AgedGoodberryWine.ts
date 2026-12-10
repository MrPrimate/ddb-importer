import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Aged Goodberry Wine (The Griffon's Saddlebag: Book Two): a bottle of 8 servings, each taking 1
 * minute to drink. A serving lets you spend Hit Dice as if after a short rest (1 extra hit point per
 * die, by hand), nourishes for a day, and adds 1d4 to Wisdom and Charisma checks and saves for the
 * next hour (the parsed effect, which takes the activity's hour).
 */
export default class AgedGoodberryWine extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink a Serving",
      activationType: "minute",
      activationValue: 1,
      activationCondition: "Spend any number of Hit Dice as if you finished a short rest, regaining 1 extra hit point per die",
      overrideActivation: true,
      addItemConsume: true,
      targetSelf: true,
      rangeSelf: true,
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    const pool = itemUses(this, "8");
    return { ...pool, uses: { ...pool.uses!, autoDestroy: true } };
  }

}
