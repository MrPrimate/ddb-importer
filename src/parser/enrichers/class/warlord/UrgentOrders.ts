import _Warlord from "./_Warlord";

/**
 * Warlord Leadership Dice option. A Bonus Action spends Leadership Dice (up to the per-turn limit)
 * so an ally within 60 feet that can see or hear the warlord uses its Reaction to move up to its
 * Speed (30 feet at most) without provoking Opportunity Attacks, and gains Temporary Hit Points
 * equal to the dice rolled.
 *
 * Also shapes DDB's copies of the action on the features that change it (Charismatic Leadership
 * adds the Charisma modifier, Booming Shout doubles the range, Tactical Flexibility allows an
 * action, Imperative Order / Advanced Orders / Unstoppable Schemes change what the ally does with
 * its Reaction), routed here by NAME_HINT_INCLUDES.
 */
export default class UrgentOrders extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: this.optionActivation,
      targetType: "ally",
      targetCount: 1,
      rangeType: "ft",
      rangeValue: this.rangeFor(60),
      ..._Warlord.spendDice({ scaling: true }),
      data: {
        healing: _Warlord.basicDamagePart({
          customFormula: `${_Warlord.spentDice()}${this.charismaBonus}`,
          types: ["temphp"],
        }),
      },
    };
  }

}
