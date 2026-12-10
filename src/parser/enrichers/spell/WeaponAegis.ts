import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll } from "../data/ActivityShapes";

/** The Magus Class: the aegis has 3d8 Hit Points, plus 1d8 per slot level above 1. */
export default class WeaponAegis extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        roll: activityRoll({ formula: "(@item.level + 2)d8", name: "Aegis Hit Points" }),
      },
    };
  }

}
