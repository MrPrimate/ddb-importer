import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Berserker's Mead (Northlands Worldbook): for 1 minute you are Immune to the first 40 points of
 * damage you take. That is 40 Temporary Hit Points here, which differ in not stacking with other
 * Temporary Hit Points; remove any left after the minute by hand.
 */
export default class BerserkersMead extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      activationCondition: "Immune to the first 40 points of damage you take in the next minute: remove any of these Temporary Hit Points left after the minute",
      data: {
        healing: DDBEnricherData.basicDamagePart({ customFormula: "40", types: ["temphp"] }),
        duration: activityDuration({ units: "minute", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

}
