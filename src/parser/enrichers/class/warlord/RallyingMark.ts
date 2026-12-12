import _Warlord from "./_Warlord";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * Warlord Leadership Dice option. A Bonus Action spends Leadership Dice (up to the per-turn limit)
 * to mark a hostile creature within 60 feet: the next ally to roll damage against it before the
 * start of the warlord's next turn adds the dice, and that ally regains Hit Points equal to them.
 * Using it spends the dice and marks the target; the card's damage button is rolled when the ally
 * hits. The ally's healing is the dice alone (without Charismatic Leadership's bonus) and is applied
 * by hand.
 *
 * Also shapes DDB's copies of the action on the features that change it (Charismatic Leadership,
 * Booming Shout, Tactical Flexibility), routed here by NAME_HINT_INCLUDES.
 */
export default class RallyingMark extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: this.optionActivation,
      targetType: "enemy",
      targetCount: 1,
      rangeType: "ft",
      rangeValue: this.rangeFor(60),
      ..._Warlord.spendDice({ scaling: true }),
      data: {
        damage: damagePatch({
          onSave: "none",
          parts: [
            _Warlord.basicDamagePart({
              customFormula: `${_Warlord.spentDice()}${this.charismaBonus}`,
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
        activityMatch: this.data.name,
        options: {
          transfer: false,
          expiry: "sourceStart",
          description: "The next ally to roll damage against this creature before the start of the warlord's next turn adds the Leadership Dice to the damage and regains Hit Points equal to the dice rolled.",
        },
      },
    ];
  }

}
