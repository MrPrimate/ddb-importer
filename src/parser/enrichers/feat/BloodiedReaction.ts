import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Northlands Bloodied Resilience, the "Bloodied Reaction" DDB action: while Bloodied, spend one Hit
 * Die as a Reaction to reduce the damage you take by the roll. DDB spends the die; the reduction
 * rolls the die actually spent as healing, as Deflect Attack does.
 */
export default class BloodiedReaction extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
      activationType: "reaction",
      activationCondition: "You are Bloodied and take damage",
      targetType: "self",
      rangeSelf: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ customFormula: "@consumed.hd", types: ["healing"] }),
      },
    };
  }

}
