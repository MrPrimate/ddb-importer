import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Lady Phantasma's Material Anchor (The Griffon's Saddlebag: Book Two): an action within 30 feet of
 * water on the Material Plane calls the ghost ship. An anchor appears within 5 feet of the water and,
 * after 1 minute, the Lady Phantasma (a 70-foot longship with a harmless ghostly crew, 10 miles per
 * hour) comes to rest nearby with you as captain. The crew leaves at dawn and returns at dusk; the
 * ship vanishes if the charm is off it for 24 hours. The ship is no creature, so DDB's utility is
 * made the call without its 5-foot template; the command phrase sending it back early is its own
 * utility. Destroying the ship destroys the charm (text).
 */
export default class LadyPhantasmasMaterialAnchor extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Call the Lady Phantasma",
      activationType: "action",
      activationCondition: "Hold the charm aloft within 30 feet of a body of water on the Material Plane: an anchor appears within 5 feet of the water, and after 1 minute the ship emerges from the Ethereal Plane",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: specialDuration("Until the ship returns to the Ethereal Plane"),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Until the Tides Call Once More", {
        condition: "Speak the command phrase: the ship and crew return to the Ethereal Plane early, dropping everything that didn't come with them into the water",
      }),
    ];
  }

}
