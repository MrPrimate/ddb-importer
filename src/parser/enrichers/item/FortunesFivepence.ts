import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRoll, instantDuration } from "../data/ActivityShapes";

/**
 * Fortune's Fivepence (The Griffon's Saddlebag: Book One): within 30 feet of the coin, a Bonus Action
 * and a command word summon it to your hand or pocket (Summon the Coin). It has 2 charges (DDB's, no
 * recovery): when your D20 Test totals 10 or lower with the coin on you, a charge flips it, adding 1d10
 * on heads or subtracting it on tails (Fate Flip). Once every 24 hours you can flip it to regain both
 * charges on heads (Recharge Flip, restored by hand).
 */
export default class FortunesFivepence extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Summon the Coin",
      activationType: "bonus",
      activationCondition: "Speak the command word within 30 feet of the coin: it flies to your hand or pocket",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: { duration: instantDuration() } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Fate Flip", {
        activationType: "special",
        condition: "Your total for a D20 Test is 10 or lower with the coin on your person: flip a coin, adding 1d10 to the test on heads (a 1) or subtracting it on tails (a 2). The coin loses this property if it reduces the total to 0 or lower",
        charges: "1",
        roll: activityRoll({ formula: "1d2", name: "Coin Flip" }),
      }),
      itemFeature("Recharge Flip", {
        activationType: "special",
        condition: "Once every 24 hours, flip a coin: on heads (a 1) the coin regains all expended charges (by hand)",
        period: "day",
        roll: activityRoll({ formula: "1d2", name: "Coin Flip" }),
      }),
    ];
  }

}
