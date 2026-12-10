import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration, selfRange } from "../data/ActivityShapes";

/**
 * Horn of Beckoning Death (Legendary Magic Items): as an action, a 30-foot sphere of crimson smoke
 * centered on the horn arrives at the start of your next turn and grows by 30 feet at the start of
 * each of your turns, for up to 10 minutes of concentration. A creature (you included) ending its
 * turn in it with 9 or fewer hit points dies. One use, restored by hand after a year.
 */
export default class HornOfBeckoningDeath extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Beckoning Death",
      activationType: "action",
      activationCondition: "Arrives at the start of your next turn and grows by 30 feet at the start of each of your turns; a creature ending its turn in it with 9 or fewer hit points dies. Restore the use after a year",
      addItemConsume: true,
      data: {
        range: selfRange(),
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "sphere", size: "30", width: "", height: "", units: "ft" },
        },
        duration: activityDuration({ units: "minute", value: "10", concentration: true }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
