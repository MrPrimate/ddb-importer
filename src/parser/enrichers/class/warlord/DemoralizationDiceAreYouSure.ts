import _Dreadlord from "./_Dreadlord";
import { savePatch } from "../../data/ActivityShapes";

/**
 * Dreadlord's Presence: when a creature ends its turn within 5 feet, a Reaction spends
 * Demoralization Dice (up to the Leadership Die limit) to force a Wisdom save (DC 8 + Charisma
 * modifier + proficiency bonus); on a failure it uses its Reaction to move 10 feet away per die
 * spent. Creatures immune to the Frightened condition pass automatically.
 */
export default class DemoralizationDiceAreYouSure extends _Dreadlord {

  override get type(): IDDBActivityType | null {
    return _Dreadlord.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      activationCondition: "A creature ends its turn within range",
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      rangeType: "ft",
      rangeValue: this.dominionRange(5),
      ..._Dreadlord.spendDemoralization({ scaling: true }),
      data: {
        save: savePatch({ ability: "wis", ..._Dreadlord.CHA_DC }),
      },
    };
  }

}
