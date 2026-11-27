import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";

/** No more than once per turn the caster rolls the slot-free Twist Fate d12 to add to or subtract from a d20 roll by a creature they can see. */
export default class WyrdSight extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Twist Fate",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: { type: "special", value: 1, condition: "Once per turn, a creature you can see makes a d20 roll: add or subtract the d12" },
        build: {
          generateRoll: true,
          rollOverride: { prompt: false, visible: true, name: "Twist Fate", formula: "1d12" },
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

}
