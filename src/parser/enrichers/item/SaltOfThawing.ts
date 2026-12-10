import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Salt of Thawing (Northlands Worldbook): a Magic action spreads the salt on a 5-foot square within
 * 10 feet, instantly melting ice up to 1 foot thick there. The parse placed a 10-foot emanation on
 * the user.
 */
export default class SaltOfThawing extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Spread Salt",
      activationType: "action",
      activationCondition: "Ice up to 1 foot thick in the area instantly melts",
      overrideActivation: true,
      overrideTarget: true,
      noTemplate: false,
      data: {
        range: { value: "10", units: "ft", special: "", override: true },
        target: {
          override: true,
          affects: { count: "", type: "", choice: false, special: "" },
          template: { count: "1", contiguous: false, type: "square", size: "5", width: "", height: "", units: "ft" },
        },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
