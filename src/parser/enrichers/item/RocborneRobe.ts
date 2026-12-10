import DDBEnricherData from "../data/DDBEnricherData";
import { activityRange, instantDuration } from "../data/ActivityShapes";

/**
 * Rocborne Robe (The Griffon's Saddlebag: Book One): 5 charges, 1d4 + 1 back at dawn (DDB's). A Magic
 * action and a charge unfurl stylized wings in a 15-foot-wide, 10-foot-long Line: each Medium or smaller
 * creature in it makes a DC 13 Strength save or is pushed 10 feet away, and you fly 10 feet straight
 * back without provoking Opportunity Attacks (Unfurl the Wings, DDB's save given its Line). Cold
 * tolerance is text.
 */
export default class RocborneRobe extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Unfurl the Wings",
      activationCondition: "Each Medium or smaller creature in the Line is pushed 10 feet away from you on a failure. You fly 10 feet straight backward without provoking Opportunity Attacks",
      overrideActivation: true,
      data: {
        target: {
          override: true,
          affects: { type: "creature", count: "", choice: false, special: "Medium or smaller creatures" },
          template: { count: "", contiguous: false, type: "line", size: "10", width: "15", height: "", units: "ft" },
        },
        range: activityRange({ units: "self", value: "" }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
