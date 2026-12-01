import _Warlord from "./_Warlord";

/**
 * Packleader's Presence level 15. While under Pass without Trace, one Leadership Die takes the Hide
 * action at the end of the warlord's turn without an action. The Battlefield Presence copy of the
 * feature is shaped by the Battlefield Presence enricher.
 */
export default class GhostsOfTheWild extends _Warlord {

  // the feature builds no activity of its own: its DDB actions (this one and its siblings) do
  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return this.isAction ? _Warlord.ACTIVITY_TYPES.UTILITY : _Warlord.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    return {
      activationType: "special",
      activationCondition: "At the end of your turn, while under Pass without Trace",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      ..._Warlord.spendDice(),
    };
  }

}
