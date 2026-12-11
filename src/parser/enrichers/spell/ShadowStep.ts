import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, selfRange } from "../data/ActivityShapes";

/**
 * The cast opens the spell for the minute; each step is a slot-free teleport of up to 60 feet from
 * dim light or darkness to dim light or darkness, which uses the turn's movement and draws no
 * opportunity attacks.
 */
export default class ShadowStep extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      targetType: "self",
      overrideTarget: true,
      data: {
        range: selfRange(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Shadow Step",
        type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Starting your turn in dim light or darkness, to dim light or darkness; uses your movement for the turn",
        }),
        target: { ...SELF_TARGET, affects: { count: "1", type: "self" } },
        build: {
          noeffect: true,
        },
      }),
    ];
  }

}
