import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation } from "../data/ActivityShapes";

/**
 * Elementalism: beckoning an element and sculpting it are separate uses of the cantrip.
 */
export default class Elementalism extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Beckon Element",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Sculpt Element",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          generateConsumption: false,
          noSpellslot: true,
          noeffect: true,
          generateUtility: true,
          activationOverride: activityActivation({
            type: "action",
            condition: "Shape a 1-foot cube of the element for 1 hour",
          }),
        },
      },
    ];
  }

}
