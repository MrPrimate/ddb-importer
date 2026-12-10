import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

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
        range: { value: null, units: "spec", special: "The object you damaged", override: true },
        target: { override: true, affects: { count: "1", type: "object", choice: false, special: "" }, template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" } },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
