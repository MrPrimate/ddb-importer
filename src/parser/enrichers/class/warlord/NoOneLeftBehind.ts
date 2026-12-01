import _Warlord from "./_Warlord";

/**
 * Commander's Presence level 18. While moving to an ally with On Your Feet!, the warlord resists all
 * damage and the ally regains an extra 1d8 Hit Points for each opportunity attack made against the
 * warlord; use once per such attack.
 */
export default class NoOneLeftBehind extends _Warlord {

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

}
