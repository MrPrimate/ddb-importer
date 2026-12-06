import { DICTIONARY } from "../../../config/_module";
import { DDBSources } from "../../../lib/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { hasItemSource } from "./_ItemActivities";

export default class Cannon extends DDBEnricherData {

  get isMageHandPress(): boolean {
    const bookIds = DDBSources.getBookIdsInCategories([DICTIONARY.sourceCategories.mageHandPress]);
    const sources = foundry.utils.getProperty(this.ddbParser.ddbDefinition, "sources") as IDDBSource[] | undefined;
    return sources?.some((source) => bookIds.includes(source.sourceId)) ?? false;
  }

  // Steinhardt's Guide to the Eldritch Hunt's cannon fires its Cannonball, which DDB types as a bullet
  get isSteinhardts(): boolean {
    return hasItemSource(this, 249);
  }

  override get override(): IDDBOverrideData {
    if (!this.isMageHandPress && !this.isSteinhardts) return {};
    return {
      data: {
        "system.ammunition.type": "cannonballs",
      },
    };
  }

}
