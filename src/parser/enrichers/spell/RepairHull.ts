import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * The touched vehicle (with at least 1 Hit Point) regains 4d12 plus the spellcasting modifier, 1d12
 * more per slot level above 3rd. DDB made it damage of an "additional" type.
 */
export default class RepairHull extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      removeDamageParts: true,
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A vehicle with at least 1 Hit Point",
          override: true,
        }),
        healing: DDBEnricherData.basicDamagePart({ number: 4, denomination: 12, bonus: "@mod", type: "healing", scalingMode: "whole", scalingNumber: 1 }),
      },
    };
  }

}
