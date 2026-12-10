import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Antlers of the True Path (Humblewood Tales): 10 minutes visualizing a familiar person, place or
 * object, then the rod pulls you toward it while it is within 1,000 feet and you keep Concentration,
 * once per dawn (DDB's use). DDB's parse made it a special activation lasting 10 minutes.
 */
export default class AntlersOfTheTruePath extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Divine the Way",
      activationType: "minute",
      activationValue: 10,
      activationCondition: "Hold the rod by the antlers and visualize a person, place or object you are familiar with, within 1,000 feet of you on the same plane of existence",
      overrideActivation: true,
      data: {
        range: { value: "1000", units: "ft", special: "", override: true },
        duration: activityDuration({ units: "spec", special: "As long as you maintain Concentration, as if concentrating on a spell", concentration: true }),
      },
    };
  }

}
