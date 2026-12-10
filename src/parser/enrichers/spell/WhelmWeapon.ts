import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Up to three weapons (two more per slot level above 1st) deal less damage for the duration, by a
 * d4 rolled once when the spell is cast. The cast rolls that d4.
 */
export default class WhelmWeapon extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Whelm Weapons",
      data: {
        target: {
          override: true,
          affects: { count: "2 * @item.level + 1", type: "object", choice: true, special: "Up to three weapons (two more per slot level above 1st)" },
          template: {},
        },
        roll: activityRoll({ formula: "1d4", name: "Damage Reduction" }),
      },
    };
  }

}
