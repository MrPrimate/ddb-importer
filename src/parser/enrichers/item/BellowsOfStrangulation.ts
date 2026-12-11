import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, durationPatch, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

export default class BellowsOfStrangulation extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "First Command Word (1 Charge)",
      targetType: "creature",
      activationType: "action",
      addItemConsume: true,
      itemConsumeValue: "1",
      noTemplate: true,
      data: {
        save: activitySave({ ability: ["con"], dc: "15" }),
        range: rangePatch({ units: "ft", value: "60" }),
        duration: durationPatch({ units: "minute", value: "1" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          name: "Second Command Word (3 Charges)",
          // a duplicate keeps the first word's consumption unless it is rebuilt
          addItemConsume: true,
          itemConsumeValue: "3",
          data: {
            range: rangePatch({ units: "self", value: null, override: true }),
            target: targetPatch({
              type: "creature",
              template: templatePatch({ type: "cone", size: "30", units: "ft" }),
              override: true,
            }),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Strangled",
        statuses: ["Incapacitated"],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Repeat the save at the end of each turn to end the effect.",
        },
      },
    ];
  }
}
