import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * The Constitution save is DDB's. Floating applies when the damage taken equals or exceeds the
 * target's Constitution score, whatever the save result, which nothing can check, so it comes from
 * its own slot-free activity rather than the save (where midi would apply it on every failure).
 */
export default class Bloat extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Floating",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The spell's damage equals or exceeds the target's Constitution score",
        }),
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
        name: "Bloat: Floating",
        activityMatch: "Floating",
        options: {
          expiry: "sourceStart",
          description: "You float 5 feet up until the start of the caster's next turn. You can move only by pushing or pulling against a fixed object or surface within reach, as if climbing, and float gently to the ground when the spell ends.",
        },
      },
    ];
  }

}
