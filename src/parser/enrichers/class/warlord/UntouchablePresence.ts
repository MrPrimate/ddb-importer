import _Warlord from "./_Warlord";
import { savePatch } from "../../data/ActivityShapes";

/**
 * Noble's Presence level 15. The warlord is always under Sanctuary (save DC 8 + Charisma modifier +
 * proficiency bonus); it ends as the spell does when the warlord acts against it and returns at the
 * start of their next turn. The save is rolled by a creature targeting the warlord; ending and
 * restoring the ward is played by hand.
 */
export default class UntouchablePresence extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Sanctuary Save",
      activationType: "special",
      activationCondition: "A creature targets you with an attack or a harmful spell",
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      rangeType: "spec",
      data: {
        save: savePatch({ ability: "wis", ..._Warlord.CHA_DC }),
      },
    };
  }

}
