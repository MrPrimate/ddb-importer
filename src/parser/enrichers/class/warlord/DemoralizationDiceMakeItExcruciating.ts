import _Dreadlord from "./_Dreadlord";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * Dreadlord's Presence: when a creature within 30 feet takes damage from an ally's weapon attack
 * roll, a Reaction spends Demoralization Dice (up to the Leadership Die limit) for that much more
 * damage of the same type.
 */
export default class DemoralizationDiceMakeItExcruciating extends _Dreadlord {

  override get type(): IDDBActivityType | null {
    return _Dreadlord.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      activationCondition: "A creature within range takes damage from an ally's weapon attack roll",
      targetType: "enemy",
      targetCount: 1,
      noTemplate: true,
      rangeType: "ft",
      rangeValue: this.dominionRange(30),
      ..._Dreadlord.spendDemoralization({ scaling: true }),
      data: {
        damage: damagePatch({
          onSave: "none",
          parts: [
            _Dreadlord.basicDamagePart({
              customFormula: _Dreadlord.spentDice(),
              types: _Dreadlord.allDamageTypes(),
            }),
          ],
        }),
      },
    };
  }

}
