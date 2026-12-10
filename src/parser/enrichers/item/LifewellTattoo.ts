import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Lifewell Tattoo (Tasha's Cauldron of Everything): necrotic resistance (DDB's modifier), and once per
 * dawn, when you would be reduced to 0 hit points, you drop to 1 instead (Life Ward), as the official
 * copy.
 */
export default class LifewellTattoo extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Life Ward",
      activationType: "special",
      activationCondition: "When you would be reduced to 0 hit points: you drop to 1 hit point instead",
      addItemConsume: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

}
