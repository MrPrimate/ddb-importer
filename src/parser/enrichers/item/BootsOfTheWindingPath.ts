import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange, instantDuration, targetPatch } from "../data/ActivityShapes";

/**
 * Boots of the Winding Path: a Bonus Action teleport of up to 15 feet to an unoccupied space you can
 * see that you occupied earlier this turn, the official item's range and target (the parse had
 * neither, and a one-turn duration).
 */
export default class BootsOfTheWindingPath extends DDBEnricherData {

  override get activity(): IDDBActivityData | null {
    // DDB's own name: another item a character nicknamed "Boots of the Winding Path" gains nothing
    if (foundry.utils.getProperty(this.ddbParser, "ddbName") !== "Boots of the Winding Path") return null;
    return {
      data: {
        range: feetRange("15"),
        target: targetPatch({
          type: "space",
          count: "1",
          choice: false,
          special: "An unoccupied space you can see that you occupied earlier this turn",
          override: true,
        }),
        duration: instantDuration(),
      },
    };
  }

}
