import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";

/**
 * Move Earth: after the initial cast, each 10 minutes a new 40-foot area can be reshaped.
 */
export default class MoveEarth extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Initial Cast",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Affect New Area",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: {
          type: "special",
          value: null,
          condition: "Every 10 minutes while concentrating, choose a new area of terrain",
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
