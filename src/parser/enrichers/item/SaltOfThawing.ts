import DDBEnricherData from "../data/DDBEnricherData";
import { activityTarget, activityTemplate, feetRange, instantDuration } from "../data/ActivityShapes";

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
        range: feetRange("10"),
        target: activityTarget({
          type: "",
          template: activityTemplate({ count: "1", type: "square", size: "5" }),
        }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
