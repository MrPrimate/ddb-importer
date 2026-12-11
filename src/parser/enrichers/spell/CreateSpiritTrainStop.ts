import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * DDB rolled the 1d10 extra healing as the cast. The cast summons the train (a utility); the extra
 * 1d10 is a slot-free heal for the caster when a short rest on the train spends Hit Dice.
 */
export default class CreateSpiritTrainStop extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Short Rest Healing",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "You or a friendly creature spends Hit Dice on a short rest while travelling",
        }),
        target: SELF_TARGET,
        build: {
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, type: "healing", scalingMode: "none", scalingNumber: null }),
        },
      }),
    ];
  }

}
