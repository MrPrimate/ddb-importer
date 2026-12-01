import _Warlord from "./_Warlord";

/**
 * Packleader's Presence level 11. If the warlord is not where they ended their last turn, or is
 * obscured from the target, their first attack each turn deals an extra 1d10 damage.
 */
export default class FleetingStrikers extends _Warlord {

  // the feature builds no activity of its own: its DDB actions (this one and its siblings) do
  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return this.isAction ? _Warlord.ACTIVITY_TYPES.DAMAGE : _Warlord.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    return {
      activationType: "special",
      activationCondition: "Your first attack this turn, having moved or while obscured from the target",
      targetType: "enemy",
      targetCount: 1,
      noTemplate: true,
      rangeType: "spec",
      data: {
        damage: {
          onSave: "none",
          parts: [_Warlord.basicDamagePart({ number: 1, denomination: 10, types: _Warlord.allDamageTypes() })],
        },
      },
    };
  }

}
