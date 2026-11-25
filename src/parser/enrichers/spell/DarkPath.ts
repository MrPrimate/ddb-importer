import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The shadowy road is a line up to 50 feet long and 10 feet wide between two points in range, so
 * the cast places a line template of that size.
 */
export default class DarkPath extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: {
          override: true,
          affects: { count: "", type: "", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "line", size: "50", width: "10", height: "", units: "ft" },
        },
      },
    };
  }

}
