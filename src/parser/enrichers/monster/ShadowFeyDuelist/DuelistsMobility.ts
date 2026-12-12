import DDBEnricherData from "../../data/DDBEnricherData";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * Duelist's Mobility: standing from prone without spending movement only happens when the duelist
 * starts its turn prone, a special activation rather than every turn start. Disadvantage on
 * opportunity attacks against it is by hand, as neither module tells an opportunity attack apart.
 */
export default class DuelistsMobility extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        activation: specialActivation("The duelist is prone at the start of its turn"),
      },
    };
  }

}
