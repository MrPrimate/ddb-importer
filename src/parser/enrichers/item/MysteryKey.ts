import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll, instantDuration } from "../data/ActivityShapes";

/** Mystery Key: the official Roll for Chance, an Action whose d100 succeeds on 5 or less (5 percent). */
export default class MysteryKey extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Roll for Chance",
      activationType: "action",
      overrideActivation: true,
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
      data: {
        duration: instantDuration(),
        roll: activityRoll({ formula: "1d100cs<6", name: "Roll for Chance", visible: false }),
      },
    };
  }

}
