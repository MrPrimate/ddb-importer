import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Lightning Runner (Frontiers of Eberron: Quickstone): a creature touching the pump expends a spell
 * slot (none with the Mark of Passage) as a Magic action to move the platform 30 feet per round
 * along a conductor stone track for 1 hour. DDB's parse targeted a 20-foot radius.
 */
export default class LightningRunner extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Work the Pump",
      activationCondition: "Expend a spell slot of 1st level or higher (not needed with the Mark of Passage). Moves forwards or backwards along the track at 30 feet until stopped as a Magic action",
      overrideActivation: true,
      targetType: "self",
      noTemplate: true,
      data: {
        target: targetPatch({
          type: "",
          count: "",
          choice: false,
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "hour", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

}
