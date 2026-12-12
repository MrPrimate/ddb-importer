import _Warlord from "./_Warlord";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * Chieftain's Presence level 11. The first creature the warlord hits that an ally damaged since the
 * end of the warlord's last turn takes an extra 1d12; the first time an ally granted an attack by
 * Battlefield Presence damages a creature the warlord damaged that turn, it deals an extra 1d4 (DDB's
 * "Wolfpack Tactics (Battlefield Presence)" action, routed here by NAME_HINTS). With AC5e the
 * warlord's 1d12 is also a once per turn damage opt-in; whether the creature was damaged by an ally
 * since the end of the warlord's last turn is judged by the player.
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
        damage: damagePatch({
          onSave: "none",
          parts: [
            _Warlord.basicDamagePart({
              number: 1,
              denomination: granted ? 4 : 12,
              types: _Warlord.allDamageTypes(),
            }),
          ],
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    // the feature and its same-named DDB action both resolve here; the passive opt-in lives on the feature
    if (this.isAction) return [];
    return [
      {
        name: "Wolfpack Tactics (Automation)",
        ac5eOnly: true,
        options: {
          transfer: true,
          description: "Optional extra 1d12 on the first creature you hit this turn that an ally damaged since the end of your last turn.",
        },
        ac5eChanges: [
          _Warlord.ChangeHelper.ac5eChange(
            "bonus=1d12; oncePerTurn; optin; hasAttack",
            20,
            "flags.automated-conditions-5e.damage.bonus",
          ),
        ],
      },
    ];
  }
}
