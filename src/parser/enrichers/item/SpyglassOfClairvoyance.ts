import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemUses } from "./_ItemActivities";

/**
 * Spyglass of Clairvoyance (Acquisitions Incorporated): as an action, look at a location within
 * 1 mile that blocks your view (a mountain, castle or forest) and make a DC 15 Wisdom check with
 * cartographer's tools to map the natural terrain within three miles of it, once per dawn (the item's use). The parsed
 * utility becomes that check.
 */
export default class SpyglassOfClairvoyance extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Map the Hidden Terrain", {
        ability: "wis", skill: "cartographer", dc: "15", self: true, charges: "1",
        condition: "Look at a location within 1 mile that blocks your view (a mountain, castle or forest); a success maps the natural terrain within three miles of it",
      }),
    ];
  }

  // the once-per-dawn use the text gives; DDB's live record can leave it out
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
