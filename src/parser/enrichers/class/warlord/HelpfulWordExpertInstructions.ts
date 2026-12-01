import _Warlord from "./_Warlord";

/**
 * Warlord level 9 (Press the Attack). When a creature benefits from the warlord's Help action, a
 * Reaction and one Leadership Die add the die to its roll, after the roll but before the outcome
 * is known.
 */
export default class HelpfulWordExpertInstructions extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      activationCondition: "A creature benefiting from your Help action rolls",
      targetType: "ally",
      targetCount: 1,
      noTemplate: true,
      ..._Warlord.spendDice(),
      data: {
        roll: {
          prompt: false,
          visible: true,
          name: "Leadership Die",
          formula: _Warlord.DIE,
        },
      },
    };
  }

}
