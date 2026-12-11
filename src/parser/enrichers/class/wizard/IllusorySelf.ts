import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, activityConsumption, itemUsesTarget, spellSlotTarget } from "../../data/ActivityShapes";

export default class IllusorySelf extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Illusory Self",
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
          consumptionOverride: activityConsumption({
            targets: [itemUsesTarget(-1), spellSlotTarget("2", "1", { scalingMode: "level" })],
            scaling: true,
          }),
        },
      },
    ];
  }

}
