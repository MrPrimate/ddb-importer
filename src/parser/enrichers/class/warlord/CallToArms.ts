import _Warlord from "./_Warlord";

/**
 * Noble's Presence level 1. On rolling Initiative, allies of the warlord's choice within 60 feet,
 * up to the Charisma modifier (minimum 1), have Advantage on their first attack roll.
 */
export default class CallToArms extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You roll Initiative",
      targetType: "ally",
      targetCount: "max(1, @abilities.cha.mod)",
      targetChoice: true,
      noTemplate: true,
      rangeType: "ft",
      rangeValue: 60,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Call to Arms",
        options: {
          transfer: false,
          // DAE's 1Attack removes it at the attack; without DAE it ends with the combat
          expiry: "combatEnd",
          description: "Advantage on the first attack roll this combat.",
        },
        changes: [_Warlord.ChangeHelper.ruleAdvantageChange("attack")],
        daeSpecialDurations: ["1Attack"],
      },
    ];
  }

}
