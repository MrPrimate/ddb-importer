import { itemCast } from "./_ItemActivities";
import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Stormhorn (Northlands Worldbook), 6 charges (1d6 at dawn): Fog Cloud (1 charge), Gust of Wind (2)
 * and Sleet Storm (3) with your spell save DC. DDB attaches only the last two; Fog Cloud is added.
 */
export default class Stormhorn extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [itemCast("Fog Cloud", { charges: 1 })];
  }

}
