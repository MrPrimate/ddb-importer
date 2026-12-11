import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation } from "../../data/ActivityShapes";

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
          consumptionOverride: {
            scaling: { allowed: true, max: "" },
            targets: [
              {
                type: "itemUses",
                target: "",
                value: -1,
                scaling: { mode: "", formula: "" },
              },
              {
                type: "spellSlots",
                value: "1",
                target: "2",
                scaling: { mode: "level", formula: "" },
              },
            ],
          },
        },
      },
    ];
  }

}
