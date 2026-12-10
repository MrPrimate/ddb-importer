import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration, activityRange } from "../data/ActivityShapes";

/**
 * Nightfall Pearl (Explorer's Guide to Wildemount): 10 minutes to activate, making everything within
 * 10 miles of it night for 24 hours (or until cancelled as an action, or attunement ends); it can't
 * be used again for 24 hours, which a once-per-day item use stands in for (a character's record
 * carries DDB's use, whose spent count is kept).
 */
export default class NightfallPearl extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Summon Night",
      activationType: "minute",
      activationValue: 10,
      noTemplate: true,
      targetSelf: true,
      addItemConsume: true,
      data: {
        range: activityRange({ units: "mi", value: "10" }),
        duration: activityDuration({ units: "hour", value: "24" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "day", type: "recoverAll", formula: "" }]);
  }

}
