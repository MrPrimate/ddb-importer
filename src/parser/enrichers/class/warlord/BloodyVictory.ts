import _Warlord from "./_Warlord";

/**
 * Chieftain's Presence level 18. When the warlord or an ally drops a hostile creature that damaged
 * the warlord, a Reaction unleashes Warcry without spending Leadership Dice, rolling a d12 instead
 * of the Leadership Die; Charisma modifier uses per Long Rest (DDB's own uses). Booming Shout's
 * doubled Warcry range (40 feet) always applies at this level.
 */
export default class BloodyVictory extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      activationCondition: "You or an ally reduce a hostile creature that damaged you to 0 Hit Points",
      targetType: "creature",
      targetCount: "max(1, 1 + @abilities.cha.mod)",
      targetChoice: true,
      noTemplate: true,
      rangeType: "ft",
      rangeValue: 40,
      data: {
        healing: _Warlord.basicDamagePart({
          customFormula: "1d12 + max(1, @abilities.cha.mod)",
          types: ["temphp"],
        }),
      },
    };
  }

}
