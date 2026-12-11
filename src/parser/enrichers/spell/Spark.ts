import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * Each spark is a ranged spell attack for 1d8 lightning (two sparks at character level 5, three at
 * 11 and four at 17, each attacked separately). DDB blinded the target on any hit; that is only on
 * a Critical Hit, so Blinded (to the end of the target's next turn) sits on the Critical Hit
 * utility.
 */
export default class Spark extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Critical Hit",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({ type: "special", value: 1, condition: "A spark's attack is a Critical Hit" }),
        build: { generateDamage: false },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Spark: Blinded",
        activityMatch: "Critical Hit",
        statuses: ["Blinded"],
        options: {
          expiry: "targetEnd",
          description: "You are Blinded until the end of your next turn.",
        },
      },
    ];
  }

}
