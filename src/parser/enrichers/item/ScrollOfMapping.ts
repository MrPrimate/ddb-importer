import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { rarityAtLeast } from "./_RarityTier";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Scroll of Mapping (The Griffon's Saddlebag: Book Two), uncommon or very rare: an action reading it
 * turns it into a map of the area within 1 mile of you, spending its one use but keeping the scroll
 * (Read the Scroll). The very rare map can also mark a familiar person or place you name for 10
 * minutes, once per 12 hours (Locate on Map: a period dnd5e lacks, so one use restored by hand).
 */
export default class ScrollOfMapping extends DDBEnricherData {

  static LOCATE = "Locate on Map";

  get isVeryRare(): boolean {
    return rarityAtLeast(this.ddbName, "very rare", "uncommon");
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const locate = itemFeature(ScrollOfMapping.LOCATE, {
      activationType: "action",
      condition: "Touch the map and ask where a familiar person or place you can name or clearly describe is: an X marks each match the map shows, following a moving target. Creatures in another form or hidden from divination don't show. Usable again after 12 hours (restore the use by hand)",
      duration: activityDuration({ units: "minute", value: "10" }),
    });
    foundry.utils.setProperty(locate, "overrides.addActivityConsume", true);
    foundry.utils.setProperty(locate, "overrides.noConsumeTargets", false);
    foundry.utils.setProperty(locate, "overrides.data.uses", { spent: 0, max: "1", recovery: [] });
    return [
      itemFeature("Read the Scroll", {
        activationType: "action",
        condition: "The script becomes a map of the area within 1 mile of you, showing structures and topography and a light at your location. The scroll is not destroyed, but can't make a different map",
        charges: "1",
      }),
      ...(this.isVeryRare ? [locate] : []),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1"),
      retainActivityUseSpent: [ScrollOfMapping.LOCATE],
    };
  }

}
