import _Warlord from "./_Warlord";

/**
 * Chieftain's Presence level 3. Whenever the warlord spends a Leadership Die, the next attack roll
 * they make before the end of their turn has Advantage.
 */
export default class SavageMomentum extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You spend a Leadership Die",
      targetType: "self",
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Savage Momentum",
        options: {
          transfer: false,
          expiry: "turnEnd",
          description: "Advantage on the next attack roll before the end of your turn.",
        },
        changes: [_Warlord.ChangeHelper.ruleAdvantageChange("attack")],
        daeSpecialDurations: ["1Attack"],
      },
    ];
  }

}
