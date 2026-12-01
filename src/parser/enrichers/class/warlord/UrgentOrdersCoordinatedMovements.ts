import _Warlord from "./_Warlord";

/**
 * Warlord level 9 (Press the Attack). Urgent Orders can spend more Leadership Dice to order one
 * more ally for each extra die; every ally ordered gains the Temporary Hit Points rolled. Booming
 * Shout's doubled range and Charismatic Leadership's Charisma bonus carry over, read from the
 * character's features.
 */
export default class UrgentOrdersCoordinatedMovements extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      targetType: "ally",
      targetCount: "@scaling",
      rangeType: "ft",
      rangeValue: this.hasWarlordFeature("Booming Shout") ? 120 : 60,
      ..._Warlord.spendDice({ scaling: true }),
      data: {
        healing: _Warlord.basicDamagePart({
          customFormula: `${_Warlord.spentDice()}${this.hasWarlordFeature("Charismatic Leadership") ? " + @abilities.cha.mod" : ""}`,
          types: ["temphp"],
        }),
      },
    };
  }

}
