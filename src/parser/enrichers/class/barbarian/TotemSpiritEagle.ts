import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, targetPatch } from "../../data/ActivityShapes";

export default class TotemSpiritEagle extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      name: "Activate",
      activationType: "special",
      data: {
        duration: this.is2014
          ? { units: "minute", value: "1" }
          : { units: "minute", value: "10" },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Dash",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateTarget: true,
          generateActivation: true,
          activationOverride: activityActivation({
            type: "bonus",
          }),
          targetOverride: targetPatch({
            type: "self",
          }),
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Totem Spirit: Eagle",
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: this.is2014 ? 60 : 600,
          description: this.ddbEnricher.data.system.description?.value,
        },
        activityMatch: "Activate",
      },
    ];
  }

}
