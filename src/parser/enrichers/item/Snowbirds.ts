import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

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
        range: { value: "100", units: "ft", special: "", override: true },
        target: {
          override: true,
          affects: { count: "", type: "", choice: false, special: "" },
          template: { count: "1", contiguous: false, type: "cylinder", size: "5", width: "", height: "10", units: "ft" },
        },
        duration: activityDuration({ units: "round", value: "1", special: "Until the start of your next turn" }),
      } as Partial<I5eActivity>,
    };
  }

}
