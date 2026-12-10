import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Wine of the Starry Void (Book of Ebon Tides): drinking it rolls 10d20, each result to be used in any
 * order in place of your ability checks, attack rolls and saving throws until all ten are spent. The
 * parse read the wine's 5-year maturing as its duration.
 */
export default class WineOfTheStarryVoid extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink the Wine",
      activationCondition: "Use each result, in any order, in place of an ability check, attack roll or saving throw (death saves included) until all ten are used",
      data: {
        roll: { prompt: false, visible: true, formula: "10d20", name: "Foreseen Rolls" },
        duration: specialDuration("Until all ten results are used"),
      },
    };
  }

}
