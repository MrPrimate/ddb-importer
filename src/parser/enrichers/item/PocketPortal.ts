import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Pocket Portal (Obojima: Tales from the Tall Grass): buried and left for 24 hours, the potion sprouts
 * into a portal to the Spirit Realm that stays open for 24 hours. Bury targets the patch of ground,
 * with the wait in its condition (the parse targeted a touched creature).
 */
export default class PocketPortal extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Bury",
      activationType: "action",
      overrideActivation: true,
      activationCondition: "After 24 hours buried, a portal to the Spirit Realm of knotted roots and mud forms there",
      overrideTarget: true,
      noTemplate: true,
      data: {
        target: targetPatch({
          type: "space",
          count: "1",
          choice: false,
          special: "The ground the potion is buried in",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "hour", value: "24" }),
      } as Partial<I5eActivity>,
    };
  }

}
