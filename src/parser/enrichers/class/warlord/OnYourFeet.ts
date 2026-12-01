import _Warlord from "./_Warlord";

/**
 * Commander's Presence level 7. A Bonus Action and one Leadership Die heal an ally within 5 feet by
 * one Leadership Die roll; an ally at 0 Hit Points also adds the Wisdom modifier, and a prone ally
 * can stand at once.
 */
export default class OnYourFeet extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.HEAL;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  get healHint(): IDDBActivityData {
    return {
      activationType: "bonus",
      targetType: "ally",
      targetCount: 1,
      noTemplate: true,
      rangeType: "ft",
      rangeValue: 5,
      ..._Warlord.spendDice(),
    };
  }

  override get activity(): IDDBActivityData {
    return {
      ...this.healHint,
      data: {
        healing: _Warlord.basicDamagePart({ customFormula: _Warlord.DIE, types: ["healing"] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        init: {
          name: "Ally at 0 Hit Points",
          type: _Warlord.ACTIVITY_TYPES.HEAL,
          id: "healOnYourFeet0H",
        },
        build: {
          generateConsumption: false,
          generateHealing: true,
          generateRange: false,
          generateTarget: false,
          healingPart: _Warlord.basicDamagePart({
            customFormula: `${_Warlord.DIE} + @abilities.wis.mod`,
            types: ["healing"],
          }),
        },
        overrides: this.healHint,
      },
    ];
  }

}
