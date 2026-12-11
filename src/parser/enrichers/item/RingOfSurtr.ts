import DDBEnricherData from "../data/DDBEnricherData";
import { activityTarget, instantDuration, specialRange } from "../data/ActivityShapes";

/**
 * Ring of Surtr (Northlands Worldbook): when you deal Fire damage to an object while wearing the
 * ring, you deal an extra 1d8 Fire damage. DDB's parsed damage roll is kept as that extra damage,
 * aimed at the object rather than at Touch.
 */
export default class RingOfSurtr extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Surtr's Flame",
      activationType: "special",
      activationCondition: "You deal Fire damage to an object while wearing the ring",
      overrideActivation: true,
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: specialRange("The object you damaged"),
        target: activityTarget({ type: "object", count: "1" }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
