import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Forecaster's Cloak (The Griffon's Saddlebag: Book Two): an action opens the cloak to show a harmless
 * sensory illusion of the weather at your location for the next 8 hours. The illusion lasts 1 minute
 * or until the cloak closes (DDB's activity took the 8 hours as its duration).
 */
export default class ForecastersCloak extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Forecast the Weather",
      activationType: "action",
      activationCondition: "Open the cloak and speak its command word: a harmless sensory effect within it shows the weather at your location for the next 8 hours",
      overrideActivation: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1", special: "Or until you close the cloak" }),
      },
    };
  }

}
