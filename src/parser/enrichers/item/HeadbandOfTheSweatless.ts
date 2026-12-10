import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Headband of the Sweatless (The Griffon's Saddlebag: Book Two): the first Constitution save against
 * extreme heat each day adds 1d4. DDB's passive +1d4 to every Constitution save is dropped for the
 * once-per-dawn utility that rolls the d4.
 */
export default class HeadbandOfTheSweatless extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Keep Cool",
      activationType: "special",
      activationCondition: "The first time you make a Constitution saving throw to resist the effects of extreme heat: add 1d4 to the total",
      overrideActivation: true,
      data: {
        roll: activityRoll({ formula: "1d4", name: "Add to the Constitution Save" }),
      },
    };
  }

}
