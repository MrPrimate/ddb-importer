import _Warlord from "./_Warlord";

/**
 * Chieftain's Presence level 3. As an action, or in place of an attack, Leadership Dice (up to the
 * per-turn limit) give the warlord and allies within 20 feet, up to 1 + Charisma modifier creatures
 * (minimum 1), Temporary Hit Points equal to the roll + Charisma modifier (minimum 1). Booming Shout
 * (Chieftain 15) doubles the range.
 */
export default class Warcry extends _Warlord {

  // the feature builds no activity of its own: its DDB actions (this one and its siblings) do
  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return this.isAction ? _Warlord.ACTIVITY_TYPES.HEAL : _Warlord.ACTIVITY_TYPES.NONE;
  }

  get warcryRange(): number {
    return this.hasWarlordFeature("Booming Shout") ? 40 : 20;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    return {
      activationType: "action",
      activationCondition: "Or in place of an attack when you take the Attack action",
      targetType: "creature",
      targetCount: "max(1, 1 + @abilities.cha.mod)",
      targetChoice: true,
      noTemplate: true,
      rangeType: "ft",
      rangeValue: this.warcryRange,
      ..._Warlord.spendDice({ scaling: true }),
      data: {
        healing: _Warlord.basicDamagePart({
          customFormula: `${_Warlord.spentDice()} + max(1, @abilities.cha.mod)`,
          types: ["temphp"],
        }),
      },
    };
  }

}
