import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The 60-foot Cube grows by 10 feet per slot level above 1st, with the damage (DDB's 1d12 Force
 * per slot level, against creatures made partly or wholly of fire).
 */
export default class Extinguish extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creature",
          choice: false,
          special: "Creatures made partially or completely of fire",
          template: templatePatch({ type: "cube", size: "50 + 10 * @item.level", units: "ft" }),
          override: true,
        }),
      },
    };
  }

}
