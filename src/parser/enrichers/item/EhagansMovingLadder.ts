import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Ehagan's Moving Ladder (The Griffon's Saddlebag: Book Two): standing on the platform, a bonus action
 * and the command word move it up to 30 feet up or down (15 carrying over 200 pounds), hovering up to
 * 60 feet; it moves sideways only by pushing off a surface, as climbing. After 10 minutes of use in
 * total it stops until the next dawn: the item's 10 uses, spent a minute of use at a time by their own
 * activity, as one move takes a bonus action.
 */
export default class EhagansMovingLadder extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Move the Platform",
      activationType: "bonus",
      activationCondition: "Standing on the platform, speak the command word: it moves up to 30 feet up or down (15 feet if it carries more than 200 pounds), hovering up to 60 feet in the air; sideways only by pushing against a fixed surface within reach, as if climbing. Spend Minute of Use for each full minute of total use",
      overrideActivation: true,
      noConsumeTargets: true,
      rangeSelf: true,
      targetType: "self",
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Minute of Use", {
        charges: "1",
        condition: "For each full minute the platform's property has been used in total (track the time between moves by hand): when the last use is spent its magic stops until the next dawn, and it floats gently to the ground if aloft",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "10", [{ period: "dawn", type: "recoverAll" }]);
  }

}
