import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, selfRange, targetPatch } from "../data/ActivityShapes";

/**
 * Fork of Eddy Summoning (Netheril's Fall): once per dawn (DDB's use) a Magic action summons the
 * book's Eldritch Eddy in an unoccupied space as close to you as possible, for 1 hour (the parse read
 * "its turn" as the duration). The eddy is the book's stat block, placed by hand.
 */
export default class ForkOfEddySummoning extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Summon Eldritch Eddy",
      activationType: "action",
      noTemplate: true,
      data: {
        range: selfRange(),
        target: targetPatch({
          type: "space",
          count: "1",
          choice: false,
          special: "An unoccupied space as close to you as possible",
          override: true,
        }),
        duration: activityDuration({ units: "hour", value: "1", special: "Or until it dies or you dismiss it as a Bonus Action" }),
      },
    };
  }

}
