import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Barbarian in a Box (Faster, Purple Worm! Everybody Dies, Vol. 1): twice a day an action calls Bob,
 * a barbarian with two battleaxes who fights at your command (his statistics by hand), and another
 * action returns him to the cube. The second call within 24 hours frees him once that task is done.
 */
export default class BarbarianInABox extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Call Bob",
      activationType: "action",
      activationCondition: "Press the cube's button: Bob appears and attacks whatever you command. After a second call within 24 hours he leaves for good once his task is done",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: instantDuration() },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Return Bob", { activationType: "action", condition: "Press the button again: Bob returns to the box" }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "2", [{ period: "day", type: "recoverAll", formula: "" }]);
  }

}
