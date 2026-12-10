import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Eagle's Vision (Obojima: Tales from the Tall Grass): for the next minute, attacking at long range
 * doesn't impose Disadvantage on your ranged weapon attack rolls: AC5e's range flag, and without
 * AC5e an effect describing it.
 */
export default class EaglesVision extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Eagle's Vision",
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("noLongDisadvantage; actionType.rwak", 20, "flags.automated-conditions-5e.range"),
        ],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Attacking at long range doesn't impose Disadvantage on your ranged weapon attack rolls.",
        },
      },
    ];
  }

}
