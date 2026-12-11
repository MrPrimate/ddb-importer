import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Shadow Portal Scroll (Book of Ebon Tides): reading it opens a portal that transports every creature
 * within 10 feet of you to the Shadow Realm, usually near its maker. Reading spends the scroll.
 */
export default class ShadowPortalScroll extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Read the Scroll",
      activationType: "action",
      activationCondition: "All creatures within 10 feet of you are transported to the Shadow Realm, usually near the scroll maker's residence",
      overrideActivation: true,
      addItemConsume: true,
      rangeSelf: true,
      targetType: "creature",
      overrideTarget: true,
      data: {
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          template: templatePatch({ count: "", contiguous: false, stationary: false, type: "radius", size: "10", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      },
    };
  }

}
