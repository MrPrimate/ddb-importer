import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivityId, itemHeal } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Potion of Rest (Humblewood Tales): drunk before a Short or Long Rest, you wake with 1d10 + 5
 * Temporary Hit Points and one less level of Exhaustion (by hand). Wake Rested is the end-of-rest heal,
 * with a long rest forward; the spent potion stays at quantity 0 so it is there when you wake.
 */
export default class PotionOfRest extends DDBEnricherData {

  static WAKE = "Wake Rested";

  static CONDITION = "You drank the potion before the rest: you also remove one level of Exhaustion";

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      activationCondition: "Drink before taking a Short or Long Rest",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until the end of your next rest"),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const wake = itemHeal(PotionOfRest.WAKE, DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, bonus: "5", types: ["temphp"] }), {
      activationType: "shortRest",
      condition: PotionOfRest.CONDITION,
      selfTarget: true,
    });
    return [
      wake,
      DDBEnricherData.longRestForward({
        targetId: itemActivityId(PotionOfRest.WAKE),
        name: PotionOfRest.WAKE,
        condition: PotionOfRest.CONDITION,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true, trackingEffect: false };
  }

}
