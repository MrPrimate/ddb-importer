import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Wisp Cloak (The Griffon's Saddlebag: Book Two): Advantage on death saving throws (DDB's effect) and
 * moving through a Medium or smaller creature's space once a turn (text). Its curse: the first time
 * on each of your turns you move or end your turn within 10 feet of a friendly creature at 0 hit
 * points, it makes a DC 13 Constitution save or suffers a failed death saving throw (the parse's save,
 * reworded and aimed at that creature).
 */
export default class WispCloak extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Curse: Betrayer's Chill",
      activationType: "special",
      activationCondition: "The first time on each of your turns you move or end your turn within 10 feet of a friendly creature with 0 hit points: on a failure, it suffers a failed death saving throw",
      targetType: "creature",
      data: {
        range: { override: true, value: "10", units: "ft", special: "" },
        duration: instantDuration(),
      },
    };
  }

}
