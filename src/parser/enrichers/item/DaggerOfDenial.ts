import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRange } from "../data/ActivityShapes";

/**
 * Dagger of Denial (Tal'Dorei Campaign Setting Reborn): a +2 dagger (DDB's). As an action, seal a
 * keyhole with its point; only the dagger unseals it, and sealing another unseals the last.
 */
export default class DaggerOfDenial extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Seal Keyhole", {
        activationType: "action",
        condition: "Place the point in a keyhole: it can't be unlocked until the dagger is placed in it again; any keyhole sealed before is unsealed",
        range: activityRange({ units: "touch", value: "" }),
      }),
    ];
  }

}
