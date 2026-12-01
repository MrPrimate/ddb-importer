import _Warlord from "./_Warlord";

/**
 * Tactician's Presence level 7. Proficiency in Intelligence saves (DDB's modifier), and when forced
 * to make a Wisdom, Intelligence or Charisma save a Reaction spends one Leadership Die to add it to
 * the save.
 */
export default class InscrutableMind extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      activationCondition: "You are forced to make a Wisdom, Intelligence or Charisma saving throw",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      ..._Warlord.spendDice(),
      data: {
        roll: {
          prompt: false,
          visible: true,
          name: "Saving Throw Bonus",
          formula: _Warlord.DIE,
        },
      },
    };
  }

}
