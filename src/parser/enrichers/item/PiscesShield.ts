import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Pisces Shield (The Griffon's Saddlebag: Book Two): submerged in water for 1 minute, its koi swim for
 * up to 24 hours (Wake the Koi). While they swim, the next 1 you roll on the d20 for an attack roll,
 * ability check or saving throw while holding it can count as a 20 (Lucky Koi, once a day: the koi
 * can't swim again for 24 hours).
 */
export default class PiscesShield extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Wake the Koi", {
        activationType: "minute",
        condition: "Submerge the shield in water: the koi swim across it for up to 24 hours. Not within 24 hours after Lucky Koi stopped them",
        duration: activityDuration({ units: "hour", value: "24" }),
      }),
      itemFeature("Lucky Koi", {
        activationType: "special",
        condition: "While the koi swim and you hold the shield, you roll a 1 on the d20 for an attack roll, ability check or saving throw: treat it as a 20. The koi stop swimming",
        period: "day",
      }),
    ];
  }

}
