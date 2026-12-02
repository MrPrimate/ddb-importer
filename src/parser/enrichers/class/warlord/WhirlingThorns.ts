import _Warlord from "./_Warlord";

/**
 * Dancer's Presence level 7. Carrying a light melee weapon, the warlord makes one attack with it as a
 * Bonus Action (DDB's action), and can spend Leadership Dice (up to the per-turn limit) for one more
 * attack each against a different target, one more creature again after Dancer's Dodge this turn.
 */
export default class WhirlingThorns extends _Warlord {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return this.isAction ? _Warlord.ACTIVITY_TYPES.UTILITY : _Warlord.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        init: { name: "Extra Attacks", type: _Warlord.ACTIVITY_TYPES.UTILITY, id: "utilWhirThornsEA" },
        build: { generateConsumption: false },
        overrides: {
          activationType: "special",
          activationCondition: "Part of the Whirling Thorns Bonus Action: one more attack per Leadership Die, each against a different target",
          targetType: "enemy",
          targetCount: "@scaling",
          noTemplate: true,
          ..._Warlord.spendDice({ scaling: true }),
        },
      },
    ];
  }

}
