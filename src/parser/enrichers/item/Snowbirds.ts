import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, activityTarget, activityTemplate, feetRange } from "../data/ActivityShapes";

/**
 * Snowbirds (Northlands Worldbook): call a buried crystal tern within 100 feet and it fills a 5-foot
 * radius, 10-foot-tall Cylinder with snow, Heavily Obscured until the start of your next turn. The
 * three birds can be set off together, one area each.
 */
export default class Snowbirds extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Snow Burst",
      activationCondition: "Call to a buried crystal bird; several buried birds can be called at once, each filling its own area",
      data: {
        range: feetRange("100"),
        target: activityTarget({
          type: "",
          template: activityTemplate({ count: "1", type: "cylinder", size: "5", height: "10" }),
        }),
        duration: activityDuration({ units: "round", value: "1", special: "Until the start of your next turn" }),
      } as Partial<I5eActivity>,
    };
  }

}
