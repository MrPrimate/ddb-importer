import _Warlord from "./_Warlord";

/**
 * Dancer's Presence level 7. When a creature misses the warlord with an attack, they regain one
 * spent Leadership Die and can move 5 feet; once between the starts of the warlord's turns.
 */
export default class BattlefieldGrace extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "A creature misses you with an attack (once until the start of your next turn)",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      ..._Warlord.spendDice({ value: -1 }),
    };
  }

}
