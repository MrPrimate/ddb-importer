import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch, targetPatch } from "../data/ActivityShapes";

/** A creature on the ground takes half the damage on a successful Dexterity save (DDB gave none) and is knocked Prone only on a failure. */
export default class GravitySpike extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({ onSave: "half" }),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A creature on the ground",
          override: true,
        }),
      },
    };
  }

}
