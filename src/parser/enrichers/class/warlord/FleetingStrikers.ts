import _Warlord from "./_Warlord";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * Packleader's Presence level 11. If the warlord is not where they ended their last turn, or is
 * obscured from the target, their first attack each turn deals an extra 1d10 damage. With AC5e it is
 * a once per turn damage opt-in on the warlord's own turn; whether it is the first attack and the
 * movement or obscurement are judged by the player.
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
        damage: damagePatch({
          onSave: "none",
          parts: [_Warlord.basicDamagePart({ number: 1, denomination: 10, types: _Warlord.allDamageTypes() })],
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    // the feature and its same-named DDB action both resolve here; the passive opt-in lives on the feature
    if (this.isAction) return [];
    return [
      {
        name: "Fleeting Strikers (Automation)",
        ac5eOnly: true,
        options: {
          transfer: true,
          description: "Optional extra 1d10 on the first attack each turn when you moved or are obscured from the target. Decline it on later attacks once the first has been made.",
        },
        ac5eChanges: [
          _Warlord.ChangeHelper.ac5eChange(
            "bonus=1d10; oncePerTurn; optin; hasAttack && (!combat.active || isTurn)",
            20,
            "flags.automated-conditions-5e.damage.bonus",
          ),
        ],
      },
    ];
  }
}
