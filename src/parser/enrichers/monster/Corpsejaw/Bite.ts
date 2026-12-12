import DDBEnricherData from "../../data/DDBEnricherData";
import { attackPatch } from "../../data/ActivityShapes";

/**
 * The corpsejaw's Adamantine Jaws trait: its bite, not its claws, scores a critical hit on a 19 or
 * 20, so the threshold is on the Bite attack rather than the actor-wide weapon threshold. The
 * adamantine bite is by hand.
 */
export default class Bite extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        attack: attackPatch({ criticalThreshold: 19 }),
      },
    };
  }

}
