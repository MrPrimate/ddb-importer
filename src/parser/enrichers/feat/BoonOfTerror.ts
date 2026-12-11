import Generic from "./Generic";
import { activitySave } from "../data/ActivityShapes";

/**
 * Heroes of Faerûn Boon of Terror. Flee, Fools! is DDB's save action, routed here by name: its DC
 * is 8 plus your Charisma modifier and Proficiency Bonus (DDB's action left a flat 8).
 * Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class BoonOfTerror extends Generic {

  static FLEE_FOOLS = "Flee, Fools!";

  override get activity(): IDDBActivityData | null {
    if (this.name !== BoonOfTerror.FLEE_FOOLS) return null;
    return {
      activationType: "reaction",
      activationCondition: "A Frightened creature you can see starts its turn within 60 feet of you",
      data: {
        save: activitySave({ ability: ["wis"], calculation: "cha" }),
      },
    };
  }

}
