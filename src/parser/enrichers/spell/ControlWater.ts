import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Control Water: the whirlpool option is the only one with a save and damage; the flood, part and redirect options share one utility.
 */
export default class ControlWater extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Create Whirlpool",
      data: {
        target: targetPatch({
          template: templatePatch({ count: "", type: "cylinder", size: "25", width: "", height: "25", units: "ft" }),
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Flood, Part, or Redirect",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "action",
          condition: "Choose one effect on each of your turns while concentrating",
        }),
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
