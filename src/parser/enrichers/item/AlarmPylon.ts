import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Alarm Pylon (D&D Beyond Drops): a Magic action touching its runes activates it with a chosen
 * trigger, ringing for 10 seconds when the trigger occurs within 300 feet, until another Magic action
 * deactivates it. The parse put a 300-foot area on the activation; the triggers are text.
 */
export default class AlarmPylon extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Activate the Pylon",
      activationType: "action",
      targetType: "object",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: activityDuration({ units: "perm", special: "Until you deactivate it with a Magic action" }),
      },
    };
  }

}
