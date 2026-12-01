import _Warlord from "./_Warlord";

/**
 * Warlord level 6. A minute of preparation spends Leadership Dice (up to the per-turn limit): five
 * chosen creatures, the warlord included if wanted, gain Temporary Hit Points equal to the roll,
 * lasting until they finish a Short or Long Rest. Each can also spend that many Hit Point Dice as
 * if on a Short Rest, which is done from their own sheets.
 */
export default class PrepareForBattle extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "minute",
      activationValue: 1,
      targetType: "creature",
      targetCount: 5,
      targetChoice: true,
      noTemplate: true,
      rangeType: "spec",
      ..._Warlord.spendDice({ scaling: true }),
      data: {
        healing: _Warlord.basicDamagePart({
          customFormula: _Warlord.spentDice(),
          types: ["temphp"],
        }),
      },
    };
  }

}
