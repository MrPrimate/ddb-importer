import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/** The damage goes to the one creature whose action is undone. */
export default class Paradox extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The creature that took the undone action",
          override: true,
        }),
      },
    };
  }

}
