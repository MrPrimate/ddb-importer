import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Draakhorn (Rise of Tiamat): a signalling artifact with no rules effect beyond its call; the
 * sounding stays a description-only utility, carrying the crew it needs as its condition.
 */
export default class Draakhorn extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Sound the Draakhorn",
      activationType: "special",
      activationCondition: "Two Medium creatures, or one Large or larger creature, hold the horn while a third creature sounds it",
    };
  }

}
