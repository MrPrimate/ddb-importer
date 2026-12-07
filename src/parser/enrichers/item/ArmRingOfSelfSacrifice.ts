import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Arm Ring of Self-Sacrifice (Northlands Worldbook).
 * - Redirection (the parsed reaction, 1 charge): when a creature you can see attacks an ally within
 *   5 feet of you, you become the attack's target instead.
 * - Aggressive Strike: spend 2 charges when you hit to deal the attack's maximum damage. A macro
 *   activity spends the charges and works out that maximum from the recent attack. The force damage
 *   the wearer takes back (the attack's minimum, which can't be reduced) is left to the table.
 */
export default class ArmRingOfSelfSacrifice extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Redirection",
      activationType: "reaction",
      activationCondition: "A creature you can see makes an attack roll against an ally within 5 feet of you: you become the target of the attack instead",
      overrideActivation: true,
      targetType: "ally",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      rangeType: "ft",
      rangeValue: 5,
      overrideRange: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      DDBEnricherData.maximumDamageActivity({
        name: "Aggressive Strike",
        condition: "When you hit a creature with an attack. You take Force damage equal to the attack's minimum possible damage, which can't be reduced in any way",
        itemConsume: "2",
        parameters: {
          title: "Aggressive Strike",
          sources: [{ type: "any" }],
          activityTypes: ["attack"],
        },
      }),
    ];
  }

}
