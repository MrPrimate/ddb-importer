import DDBEnricherData from "../data/DDBEnricherData";
import { activityTarget, activityTemplate } from "../data/ActivityShapes";

/**
 * The shadowy road is a line up to 50 feet long and 10 feet wide between two points in range, so
 * the cast places a line template of that size.
 */
export default class DarkPath extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: activityTarget({
          type: "",
          template: activityTemplate({ type: "line", size: "50", width: "10" }),
        }),
      },
    };
  }

}
