import Generic from "./Generic";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Dragonlance Knight of the Crown. Commanding Rally is DDB's action, routed here by name: one ally
 * within 30 feet makes a weapon attack with its reaction, adding a d8 to the damage if it hits. The
 * ally rolls its own attack, so the d8 is a roll on the card.
 * Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class KnightOfTheCrown extends Generic {

  static COMMANDING_RALLY = "Knight of the Crown: Commanding Rally";

  override get activity(): IDDBActivityData | null {
    if (this.name !== KnightOfTheCrown.COMMANDING_RALLY) return null;
    return {
      name: KnightOfTheCrown.COMMANDING_RALLY,
      activationType: "bonus",
      targetType: "ally",
      targetCount: "1",
      data: {
        range: rangePatch({ units: "ft", value: "30" }),
        roll: {
          name: "Rally Damage Bonus",
          formula: "1d8",
        },
      },
    };
  }

}
