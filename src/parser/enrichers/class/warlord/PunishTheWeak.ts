import _Warlord from "./_Warlord";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * Dreadlord's Presence level 11. Once per turn the creature marked for punishment takes an extra
 * 1d8 damage, 1d12 if it is Frightened of the warlord (DDB's "Punish the Weak (Frightened)" action,
 * routed here by NAME_HINTS).
 */
export default class PunishTheWeak extends _Warlord {

  // the feature builds no activity of its own: its DDB actions (this one and its siblings) do
  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return this.isAction ? _Warlord.ACTIVITY_TYPES.DAMAGE : _Warlord.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    const frightened = this.variant === "Frightened";
    return {
      activationType: "special",
      activationCondition: frightened
        ? "Once per turn, the marked creature takes damage while Frightened of you"
        : "Once per turn, the marked creature takes damage",
      targetType: "enemy",
      targetCount: 1,
      noTemplate: true,
      rangeType: "spec",
      data: {
        damage: damagePatch({
          onSave: "none",
          parts: [
            _Warlord.basicDamagePart({
              number: 1,
              denomination: frightened ? 12 : 8,
              types: _Warlord.allDamageTypes(),
            }),
          ],
        }),
      },
    };
  }

}
