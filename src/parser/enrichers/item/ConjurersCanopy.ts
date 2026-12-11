import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll, durationPatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/** AU 2024: an hour-long 20-foot cube of shelter; the stick then rests for 1d12 hours. */
export default class ConjurersCanopy extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Raise Canopy",
      targetType: "creature",
      activationType: "action",
      data: {
        duration: durationPatch({ units: "hour", value: "1" }),
        target: targetPatch({
          type: "creature",
          template: templatePatch({ type: "cube", size: "20", units: "ft" }),
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        id: "ddbCanopyLower01",
        overrides: {
          name: "Lower Canopy (1d12 Hours to Reuse)",
          noTemplate: true,
          targetType: "self",
          data: {
            duration: durationPatch({ units: "inst", value: "" }),
            roll: activityRoll({ formula: "1d12", name: "Hours Before Reuse" }),
          },
        },
      },
    ];
  }

}
