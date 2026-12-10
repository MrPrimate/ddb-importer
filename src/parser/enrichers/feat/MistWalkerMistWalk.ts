import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange } from "../data/ActivityShapes";

export default class MistWalkerMistWalk extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    return {
      targetSelf: true,
      activationCondition: "When you take damage or fail a saving throw to avoid or end the Grappled or Restrained condition",
      data: {
        range: feetRange("15"),
        target: {
          override: true,
          prompt: false,
          affects: {
            count: "1",
            type: "self",
          },
          template: {},
        },
      },
    };
  }

}
