import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Bell of Alarm (The Griffon's Saddlebag: Book Two): 4 charges, all regained at dawn; an action and a
 * charge set a timer of up to 8 hours, ringing in your ears within a mile. A bonus action ends it.
 */
export default class BellOfAlarm extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Set a Timer",
      activationCondition: "Shake the bell and speak the command word and a time of up to 8 hours; end it with a bonus action",
      overrideActivation: true,
      addItemConsume: true,
      data: {
        duration: activityDuration({ units: "hour", value: "8", special: "Up to 8 hours" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "4", [{ period: "dawn", type: "recoverAll" }]);
  }

}
