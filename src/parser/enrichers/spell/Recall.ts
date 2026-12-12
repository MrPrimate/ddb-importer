import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { descriptionPatch, reactionActivation } from "../data/ActivityShapes";

/**
 * The cast records the caster's location (a marker until the end of their next turn). Teleport Back
 * (slot-free) is the reaction that returns them there before the triggering attack or spell, ending
 * the spell.
 */
export default class Recall extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Record Location",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Teleport Back",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: reactionActivation("An attack roll, a creature casting a spell, or a creature moving within 5 feet of you"),
        target: SELF_TARGET,
        build: {
          generateRange: true,
          rangeOverride: SELF_RANGE,
        },
        overrides: {
          data: {
            sort: 2,
            description: descriptionPatch({ chatFlavor: "Teleport to the recorded location (or the nearest unoccupied space) before the trigger resolves; the spell ends." }),
          },
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Recall: Location Recorded",
        activityMatch: "Record Location",
        options: {
          expiry: "sourceEnd",
          description: "Until the end of your next turn, you can use your reaction to teleport back to the recorded location.",
        },
      },
    ];
  }

}
