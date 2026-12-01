import _Dreadlord from "./_Dreadlord";

/**
 * Dreadlord's Presence: when a creature attacks an ally within 30 feet, a Reaction spends one
 * Demoralization Die, rolled and subtracted from the attack roll.
 */
export default class DemoralizationDiceDontTouchThat extends _Dreadlord {

  override get type(): IDDBActivityType | null {
    return _Dreadlord.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      activationCondition: "A creature attacks an ally within range",
      targetType: "enemy",
      targetCount: 1,
      noTemplate: true,
      rangeType: "ft",
      rangeValue: this.dominionRange(30),
      ..._Dreadlord.spendDemoralization(),
      data: {
        roll: {
          prompt: false,
          visible: true,
          name: "Attack Roll Penalty",
          formula: _Dreadlord.DIE,
        },
      },
    };
  }

}
