import DDBEnricherData from "../../data/DDBEnricherData";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * Burning Belly: the swallowed creature "takes 14 (4d6) fire damage at the start of each of its
 * turns", so the parser's 4d6 damage activity is rolled then, not as the tophet's action. The
 * rescuer's fire damage is by hand.
 */
export default class BurningBelly extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    for (const activity of Object.values(this.document.system.activities as Record<string, IActivityData>)) {
      if (activity.type === "damage") activity.activation = specialActivation("At the start of each of the swallowed creature's turns");
    }
  }

}
