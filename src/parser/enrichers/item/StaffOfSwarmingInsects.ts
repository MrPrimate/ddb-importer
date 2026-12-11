import DDBEnricherData from "../data/DDBEnricherData";
import { actionActivation, durationPatch, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Insect Cloud: one charge fills a 30-foot emanation on the wielder with harmless insects for 10
 * minutes (heavily obscured for everyone else). The spells arrive as cast activities from DDB.
 */
export default class StaffOfSwarmingInsects extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Insect Cloud", type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
        build: {
          generateActivation: true,
          activationOverride: actionActivation(),
          generateDuration: true,
          durationOverride: durationPatch({ units: "minute", value: "10" }),
          generateRange: true,
          rangeOverride: rangePatch({ units: "self" }),
          generateTarget: true,
          targetOverride: targetPatch({
            type: "",
            choice: false,
            special: "Heavily obscured for creatures other than you",
            template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "30", units: "ft" }),
          }),
          generateConsumption: false,
        },
        overrides: {
          addItemConsume: true,
        },
      },
    ];
  }

}
