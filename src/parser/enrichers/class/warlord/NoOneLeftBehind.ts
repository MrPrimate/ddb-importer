import _Warlord from "./_Warlord";

/**
 * Commander's Presence level 18. While moving to an ally with On Your Feet!, the warlord resists all
 * damage and the ally regains an extra 1d8 Hit Points for each opportunity attack made against the
 * warlord; use once per such attack.
 */
export default class NoOneLeftBehind extends _Warlord {

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "An opportunity attack is made against you during On Your Feet! movement",
      targetType: "ally",
      targetCount: 1,
      noTemplate: true,
      noConsumeTargets: true,
      data: {
        healing: _Warlord.basicDamagePart({ number: 1, denomination: 8, types: ["healing"] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        init: { name: "Move to Ally", type: _Warlord.ACTIVITY_TYPES.UTILITY, id: "utilNoOneLBMove1" },
        build: { generateConsumption: false },
        overrides: {
          activationType: "special",
          activationCondition: "You move up to your Speed toward the ally with On Your Feet!",
          targetType: "self",
          rangeSelf: true,
          noTemplate: true,
          noConsumeTargets: true,
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "No One Left Behind: Resistance",
        activityMatch: "Move to Ally",
        options: {
          transfer: false,
          // On Your Feet! is a Bonus Action, so the movement is always on the warlord's own turn; nothing
          // marks the end of one movement, so the end of that turn is the closest expiry
          expiry: "turnEnd",
          description: "Resistance to all damage during the On Your Feet! movement. Delete the effect when the movement ends.",
        },
        changes: [_Warlord.ChangeHelper.damageResistanceChange("ALL")],
      },
    ];
  }
}
