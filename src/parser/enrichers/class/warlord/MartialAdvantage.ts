import _Warlord from "./_Warlord";

/**
 * Commander's Presence level 11. Once per turn, an extra 2d6 damage to a creature hit with a weapon
 * attack while it is within 5 feet of an ally that isn't Incapacitated.
 */
export default class MartialAdvantage extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "Once per turn, you hit a creature within 5 feet of an ally with a weapon attack",
      targetType: "enemy",
      targetCount: 1,
      noTemplate: true,
      rangeType: "spec",
      data: {
        damage: {
          onSave: "none",
          parts: [_Warlord.basicDamagePart({ number: 2, denomination: 6, types: _Warlord.allDamageTypes() })],
        },
      },
    };
  }

}
