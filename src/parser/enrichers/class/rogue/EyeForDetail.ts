import DDBEnricherData from "../../data/DDBEnricherData";
import { activityCheck, checkPatch } from "../../data/ActivityShapes";

export default class EyeForDetail extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CHECK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Perception",
      data: {
        check: activityCheck({
          associated: "per",
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          name: "Investigation",
          data: {
            check: checkPatch({
              associated: "inv",
            }),
          },
        },
      },
    ];
  }

}
