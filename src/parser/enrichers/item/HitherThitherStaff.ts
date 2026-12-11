import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { activityDuration, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Hither-Thither Staff (Legendary Magic Items): a quarterstaff with 4 charges (1d4 at dawn, DDB's),
 * kept spent across a re-import. One charge as an action creates two linked portals on flat
 * surfaces within 1,500 feet for 24 hours, or relocates one or both; a bonus action closes both or
 * suppresses one.
 */
export default class HitherThitherStaff extends DDBEnricherData {

  /** The parse gave the staff's attack the portals' duration. */
  override get activity(): IDDBActivityData {
    return { primaryOnly: true, data: { duration: instantDuration() } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const range = feetRange("1500");
    return [
      itemFeature("Create Portals", {
        activationType: "action",
        condition: "Two linked portals (up to 6 feet high and 4 feet wide) on flat surfaces you can see; the effect ends if they move more than 1 mile apart",
        charges: "1",
        range,
        duration: activityDuration({ units: "hour", value: "24" }),
      }),
      itemFeature("Relocate Portals", {
        activationType: "action",
        condition: "Move one or both portals to flat surfaces you can see",
        charges: "1",
        range,
      }),
      itemFeature("Close or Suppress Portals", {
        activationType: "bonus",
        condition: "While holding the staff: close both portals (ending the effect), or suppress one until you relocate it",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "4", [{ period: "dawn", type: "formula", formula: "1d4" }]);
  }

}
