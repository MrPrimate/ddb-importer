import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";

/**
 * Control Water: the whirlpool option is the only one with a save and damage; the flood, part and redirect options share one utility.
 */
export default class ControlWater extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Create Whirlpool",
      data: {
        target: {
          template: { type: "cylinder", size: "25", height: "25", width: "", units: "ft", count: "" },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Flood, Part, or Redirect",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: {
          type: "action",
          value: null,
          condition: "Choose one effect on each of your turns while concentrating",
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
