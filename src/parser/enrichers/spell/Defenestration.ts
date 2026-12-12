import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * A failed Strength save pushes the target 20 feet through a window for 4d6 slashing and the prone
 * condition; a success only pushes it 10 feet, with no damage. The push grows by 5 feet per slot
 * level above 2nd and is moved by hand.
 */
export default class Defenestration extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({ onSave: "none" }),
      },
    };
  }

}
