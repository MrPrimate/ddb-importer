import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Wand of the Poltergeist (Grim Hollow Campaign Guide): 7 charges casting Animate Objects, Major
 * Image or Shatter with your spell save DC, regaining 1d6 + 1 at dusk (DDB's). Expending the last
 * charge calls for a d20: on a 20 the wand explodes into splinters and is destroyed.
 */
export default class WandOfThePoltergeist extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Last Charge", {
        condition: "When you expend the wand's last charge: on a 20 the wand explodes into splinters and is destroyed",
        roll: activityRoll({ formula: "1d20", name: "Last Charge" }),
      }),
    ];
  }

}
