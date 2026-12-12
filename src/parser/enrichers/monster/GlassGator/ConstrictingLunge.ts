import DDBEnricherData from "../../data/DDBEnricherData";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * Constricting Lunge: the Strength save against Prone follows a Claw hit after a 10-foot jump and
 * costs nothing; the bonus action is the Constrict attack against a prone target, used from its own
 * feature.
 */
export default class ConstrictingLunge extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        activation: specialActivation("The gator jumps at least 10 feet straight toward a target and then hits it with a Claw attack on the same turn"),
      },
    };
  }

}
