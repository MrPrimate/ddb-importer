import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Northlands Blessing of Hel. Resurgence: becoming Stable from a third successful Death Saving
 * Throw, or being stabilized, heals 1d6 + Proficiency Bonus. Death save Advantage and the cantrips
 * come from DDB.
 */
export default class BlessingOfHel extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Resurgence",
      type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
      activationType: "special",
      activationCondition: "You become Stable after a third successful Death Saving Throw, or another creature stabilizes you",
      targetType: "self",
      rangeSelf: true,
      noConsumeTargets: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, bonus: "@prof", types: ["healing"] }),
      },
    };
  }

}
