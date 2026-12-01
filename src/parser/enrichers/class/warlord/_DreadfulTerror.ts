import _Dreadlord from "./_Dreadlord";

/**
 * Dreadlord's Presence level 18 options: when a target becomes Frightened of the warlord,
 * Demoralization Dice add a condition until the start of the warlord's next turn. Subclasses name
 * the dice spent and the condition.
 */
export default abstract class _DreadfulTerror extends _Dreadlord {

  abstract get cost(): number;

  abstract get status(): string | null;

  override get type(): IDDBActivityType | null {
    return _Dreadlord.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "A target becomes Frightened of you",
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      rangeType: "spec",
      rangeSpecial: "The creature that became Frightened of you",
      ...(this.cost > 0 ? _Dreadlord.spendDemoralization({ value: this.cost }) : { noConsumeTargets: true }),
    };
  }

  override get effects(): IDDBEffectHint[] {
    const status = this.status;
    if (!status) return [];
    return [
      {
        name: `${this.data.name}`,
        activityMatch: this.data.name,
        statuses: [status],
        options: {
          transfer: false,
          expiry: "sourceStart",
        },
      },
    ];
  }

}
