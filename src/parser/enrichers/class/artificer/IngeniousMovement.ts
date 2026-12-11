import Generic from "../Generic";
import { rangePatch, targetPatch } from "../../data/ActivityShapes";

export default class IngeniousMovement extends Generic {

  // the teleport is part of the Flash of Genius reaction, so it spends nothing of its own
  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      activationCondition: "As part of the Reaction when you use Flash of Genius",
      noConsumeTargets: true,
      data: {
        range: rangePatch({ units: "ft", value: "30", override: true }),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "You or a willing creature you can see",
          override: true,
        }),
      },
    };
  }

}
