import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Reaver's Lodestone (Northlands Worldbook), 3 charges (1d3 at dawn): whisper "person" or "gold"
 * (1 charge each) and the stone pulls toward gatherings of people or toward valuables for 1 minute,
 * its range set by their size or worth.
 */
export default class ReaversLodestone extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const duration = activityDuration({ value: "1", units: "minute" });
    return [
      itemFeature("Person", {
        activationType: "action",
        charges: "1",
        duration,
        condition: "The stone pulls toward gatherings of people: 1 mile per 100 humanoids, 10 miles for 1,000, 100 miles for 10,000",
      }),
      itemFeature("Gold", {
        activationType: "action",
        charges: "1",
        duration,
        condition: "The stone pulls toward valuables: 10 feet for coins or art worth 100 GP, 100 feet for 1,000 GP, 1,000 feet for 10,000 GP",
      }),
    ];
  }

}
