import _Warlord from "./_Warlord";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * Paragon's Presence level 3. Once per turn in the Attack action, Leadership Dice (up to the
 * per-turn limit) apply Rallying Mark as part of a melee weapon attack, and the dice are added to
 * that attack's damage.
 */
export default class HeroicStrike extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "Once per turn, as part of a melee weapon attack in the Attack action",
      targetType: "enemy",
      targetCount: 1,
      noTemplate: true,
      rangeType: "spec",
      ..._Warlord.spendDice({ scaling: true }),
      data: {
        damage: damagePatch({
          onSave: "none",
          parts: [
            _Warlord.basicDamagePart({
              customFormula: _Warlord.spentDice(),
              types: _Warlord.allDamageTypes(),
            }),
          ],
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Rallying Mark",
        options: {
          transfer: false,
          expiry: "sourceStart",
          description: "The next ally to roll damage against this creature before the start of the warlord's next turn adds the Leadership Dice to the damage and regains Hit Points equal to the dice rolled.",
        },
      },
    ];
  }

}
