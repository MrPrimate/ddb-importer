import _Warlord from "./_Warlord";

/**
 * Warlord level 14. An action and one Leadership Die move up to five allies that can see or hear
 * the warlord up to half their Speed without provoking Opportunity Attacks. The Tactician's
 * Unstoppable Schemes copy (through hostile creatures' spaces) is routed here by
 * NAME_HINT_INCLUDES.
 */
export default class ShiftTheField extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "action",
      targetType: "ally",
      targetCount: 5,
      targetChoice: true,
      noTemplate: true,
      ..._Warlord.spendDice(),
    };
  }

}
