import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration, usesPatch } from "../data/ActivityShapes";

/**
 * Bead of Nourishment and Bead of Refreshment: the official items' single Consume activity, spending
 * the bead (used up, so the stack goes down), instantaneous and on yourself. The official activity
 * has no activation type; the parser's Action becomes Special.
 */
export default abstract class DissolvingBead extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Consume",
      activationType: "special",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  // the parser keeps wondrous consumables (and wands, trinkets and rings) when their uses run out,
  // but a dissolved bead is gone
  override get override(): IDDBOverrideData {
    return { data: { system: { uses: usesPatch({ autoDestroy: true }) } } };
  }

}
