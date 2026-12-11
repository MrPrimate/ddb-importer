import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activityRoll } from "../data/ActivityShapes";

/**
 * The target saves on the cast and at the start of each of the caster's turns, losing 1d4 + 1 years
 * on a success or 1 year on a failure, as printed. DDB's Exhaustion on every failed save is wrong:
 * a level comes with each 5 years lost, so the years are rolled with a slot-free utility and the
 * exhaustion and age are tracked by hand.
 */
export default class DoomOfSummerYears extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      noeffect: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("con", "At the start of each of your turns", "Turn Save", null),
      slotFreeActivity({
        name: "Years Lost",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The target succeeds on its save (1 year on a failure); 1 level of exhaustion per 5 years lost",
        }),
        build: {
          noeffect: true,
        },
        overrides: {
          data: {
            roll: activityRoll({ formula: "1d4 + 1", name: "Years Lost" }),
          },
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

}
