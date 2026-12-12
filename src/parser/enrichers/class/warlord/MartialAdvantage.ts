import _Warlord from "./_Warlord";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * Commander's Presence level 11. Once per turn, an extra 2d6 damage to a creature hit with a weapon
 * attack while it is within 5 feet of an ally that isn't Incapacitated. With AC5e it is a once per
 * turn damage opt-in on a weapon attack (not an Unarmed Strike, which dnd5e also calls mwak), gated
 * on a token within 5 feet of the target whose disposition differs from the target's: AC5e cannot
 * read the warlord's own disposition, and an opposite-disposition test never matches a Neutral or
 * Secret target. The warlord is excluded by counting one more when adjacent; AC5e skips
 * Incapacitated and dead tokens. A neutral bystander next to a hostile target also counts, which the
 * player judges at the opt-in.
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
        damage: damagePatch({
          onSave: "none",
          parts: [_Warlord.basicDamagePart({ number: 2, denomination: 6, types: _Warlord.allDamageTypes() })],
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    // the feature and its same-named DDB action both resolve here; the passive opt-in lives on the feature
    if (this.isAction) return [];
    return [
      {
        name: "Martial Advantage (Automation)",
        ac5eOnly: true,
        options: {
          transfer: true,
          description: "Optional once per turn extra 2d6 on a weapon hit against a creature within 5 feet of an ally that isn't Incapacitated.",
        },
        ac5eChanges: [
          _Warlord.ChangeHelper.ac5eChange(
            "bonus=2d6; oncePerTurn; optin; weapon && checkNearby(opponentId, 'different', 5, {count: (distance <= 5 ? 2 : 1)})",
            20,
            "flags.automated-conditions-5e.damage.bonus",
          ),
        ],
      },
    ];
  }
}
