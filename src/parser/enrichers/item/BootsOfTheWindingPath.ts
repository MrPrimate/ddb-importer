import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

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
        range: { value: "15", units: "ft", special: "", override: true },
        target: {
          override: true,
          affects: { count: "1", type: "space", choice: false, special: "An unoccupied space you can see that you occupied earlier this turn" },
        },
        duration: instantDuration(),
      },
    };
  }

}
