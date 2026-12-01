import _Warlord from "./_Warlord";

/**
 * Warlord level 9 (Press the Attack). When a creature regains Hit Points from Rallying Mark, a
 * Reaction and one Leadership Die heal another creature within 60 feet of the attacker by the same
 * amount, which is entered by hand.
 */
export default class RallyingMarkBoostMorale extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      activationCondition: "A creature regains Hit Points from Rallying Mark",
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      rangeType: "ft",
      rangeValue: 60,
      ..._Warlord.spendDice(),
    };
  }

}
