import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * DDB's heal is right (3d6, 2d6 more per slot level above 1st). The imperfect mending lowers the
 * target's Hit Point maximum by 1d6 (+1d6 per slot level), the slot-free Imperfect Mending, damage
 * of the `maximum` type; the minimum of 1 is text.
 */
export default class FlawedReconstruction extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Imperfect Mending",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "With the healing: the target's Hit Point maximum is reduced, to a minimum of 1",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "maximum", scalingMode: "whole", scalingNumber: 1 })],
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

}
