import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * DDB made the caster Invisible for the whole minute. The cast applies a marker; at the end of a
 * turn in which the caster hit with an attack roll, the slot-free Fade makes them Invisible until
 * the start of their next turn, or until the concentration ends (Fade joins it).
 */
export default class VeilOfTheReaper extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Fade",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The end of a turn in which you hit a creature with an attack roll",
        }),
        target: SELF_TARGET,
        build: {
          generateRange: true,
          rangeOverride: SELF_RANGE,
        },
        overrides: {
          data: {
            sort: 2,
            flags: { ddbimporter: { joinConcentration: true } },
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
        name: "Veil of the Reaper: Veiled",
        activityMatch: "Cast",
        options: {
          // the text's "until the start of your next turn" belongs to Fade's invisibility
          durationSeconds: 60,
          expiry: null,
          description: "At the end of any turn in which you hit a creature with an attack roll, you have the Invisible condition until the start of your next turn (Fade).",
        },
      },
      {
        name: "Veil of the Reaper: Invisible",
        activityMatch: "Fade",
        statuses: ["Invisible"],
        options: {
          durationSeconds: null,
          expiry: "sourceStart",
        },
      },
    ];
  }

}
