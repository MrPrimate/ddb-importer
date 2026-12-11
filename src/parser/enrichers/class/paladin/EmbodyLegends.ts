import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, activityConsumption, itemUsesTarget, spellSlotTarget } from "../../data/ActivityShapes";

export default class EmbodyLegends extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Reroll Saving Throw",
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      targetType: "self",
      activationType: "reaction",
      noConsumeTargets: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Spend Spell Slot to Restore Use",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateTarget: true,
          generateActivation: true,
          generateUtility: true,
          activationOverride: activityActivation({
            type: "none",
          }),
          consumptionOverride: activityConsumption({ targets: [itemUsesTarget(-1), spellSlotTarget("5")] }),
        },
      },
    ];
  }

}
