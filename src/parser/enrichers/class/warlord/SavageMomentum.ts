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
          description: "Advantage on the next attack roll before the end of your turn. Without DAE or AC5e the effect lasts for every attack until the end of the turn.",
        },
        changes: [_Warlord.ChangeHelper.ruleAdvantageChange("attack")],
        ac5eChanges: [_Warlord.ChangeHelper.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.attack.advantage")],
        // DAE and AC5e each end the effect after the one attack; the native expiry is the ceiling
        daeSpecialDurations: ["1Attack"],
      },
    ];
  }

}
