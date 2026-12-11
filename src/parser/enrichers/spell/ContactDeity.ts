import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activityRoll } from "../data/ActivityShapes";

/**
 * The cast rolls how many yes-or-no questions the caster can ask (1d6). The d20 rolled with it is
 * the slot-free Manifestation Roll: on a 1 the deity appears and attacks for the spell's duration.
 */
export default class ContactDeity extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      targetType: "self",
      data: {
        sort: 1,
        roll: activityRoll({ formula: "1d6", name: "Questions" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Manifestation Roll",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "When you cast the spell: on a 1 the deity appears and attacks creatures, including you",
        }),
        target: SELF_TARGET,
        build: { noeffect: true },
        overrides: {
          data: {
            sort: 2,
            roll: activityRoll({ formula: "1d20", name: "Manifestation" }),
          },
        },
      }),
    ];
  }

}
