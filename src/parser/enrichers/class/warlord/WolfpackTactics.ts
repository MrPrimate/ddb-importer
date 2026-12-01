import _Warlord from "./_Warlord";

/**
 * Chieftain's Presence level 11. The first creature the warlord hits that an ally damaged since the
 * end of the warlord's last turn takes an extra 1d12; the first time an ally granted an attack by
 * Battlefield Presence damages a creature the warlord damaged that turn, it deals an extra 1d4 (DDB's
 * "Wolfpack Tactics (Battlefield Presence)" action, routed here by NAME_HINTS).
 */
export default class WolfpackTactics extends _Warlord {

  // the feature builds no activity of its own: its DDB actions (this one and its siblings) do
  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return this.isAction ? _Warlord.ACTIVITY_TYPES.DAMAGE : _Warlord.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    const granted = this.variant === "Battlefield Presence";
    return {
      activationType: "special",
      activationCondition: granted
        ? "An ally's Battlefield Presence attack damages a creature you damaged this turn"
        : "You hit a creature an ally damaged since the end of your last turn",
      targetType: "enemy",
      targetCount: 1,
      noTemplate: true,
      rangeType: "spec",
      data: {
        damage: {
          onSave: "none",
          parts: [
            _Warlord.basicDamagePart({
              number: 1,
              denomination: granted ? 4 : 12,
              types: _Warlord.allDamageTypes(),
            }),
          ],
        },
      },
    };
  }

}
