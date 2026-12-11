import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { targetPatch } from "../data/ActivityShapes";

/**
 * The cast places the sphere of dim light. An ally in the light takes a Bonus Action to absorb it
 * for 2d6 Temporary Hit Points: the slot-free Absorb Light, which DDB rolled as the cast. DDB scales
 * it by 1d6 per slot level above 3rd, the spell's level (the text says above 4th). Revealing
 * Invisible creatures is left to the table.
 */
export default class HarvestMoonglow extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Absorb Light",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: { type: "bonus", value: 1, condition: "Taken by an ally within the light" },
        target: targetPatch({
          type: "ally",
          count: "1",
          choice: false,
          special: "An ally within the light",
          template: {},
          override: true,
        }),
        build: {
          noeffect: true,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, type: "temphp", scalingMode: "whole", scalingNumber: 1 }),
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

}
