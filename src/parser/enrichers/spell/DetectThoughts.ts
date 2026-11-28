import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";

/**
 * Detect Thoughts: sensing surface thoughts is the passive use; probing deeper is the Wisdom save.
 */
export default class DetectThoughts extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Probe Deeper",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Sense Thoughts",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: {
          type: "action",
          value: null,
          condition: "Detect thinking creatures within 30 feet or read surface thoughts",
        },
        target: null,
        build: {
          generateTarget: true,
          generateRange: true,
          noeffect: true,
          generateUtility: true,
        },
      }),
    ];
  }

}
