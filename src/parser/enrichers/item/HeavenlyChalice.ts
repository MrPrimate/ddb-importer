import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Heavenly Chalice (The Griffon's Saddlebag: Book Two): a goblet holding one potion. DDB types it a
 * container, which can't have activities, so it becomes wondrous equipment. A creature with a
 * magical connection to a celestial spends 1 minute praying over a potion of healing in it to
 * sanctify it for 24 hours: a pool of hit points equal to the potion's maximum roll that drinkers
 * draw from. Once a day.
 */
export default class HeavenlyChalice extends DDBEnricherData {

  override get documentStub(): IDDBDocumentStub {
    return {
      documentType: "equipment",
      parsingType: "wondrous",
      replaceDefaultActivity: false,
      systemType: { value: "wondrous" },
    };
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Sanctify Potion", {
        activationType: "minute",
        condition: "A cleric, paladin, or other creature with a magical connection to a celestial recites a prayer over a potion of healing poured into the cup. The potion becomes a pool of hit points equal to its maximum possible healing; a drinker restores any number of them, and the potion is gone when the pool is empty. It stays sanctified for 24 hours or until spilled or poured out",
        period: "day",
        duration: activityDuration({ units: "hour", value: "24" }),
      }),
    ];
  }

}
