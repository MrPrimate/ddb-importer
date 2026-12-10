import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Bottle of Boundless Coffee (Strixhaven: A Curriculum of Chaos): each drink rolls a d20, and on a 1
 * the bottle won't dispense for the next hour. The parse took that hour as the drink's duration.
 */
export default class BottleOfBoundlessCoffee extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink Coffee",
      activationType: "special",
      activationCondition: "On a 1, the bottle refuses to dispense coffee for the next hour",
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
        roll: { prompt: false, visible: true, formula: "1d20", name: "Coffee Check" },
      },
    };
  }

}
