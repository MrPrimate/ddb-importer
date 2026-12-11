import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration, feetRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Egg of Primal Water (The Griffon's Saddlebag: Book Two): an action throws the egg at a point within
 * 30 feet, where it shatters into a pool up to 40 feet across, the surface of a 20-foot-deep demiplane
 * of potable elemental water, for 24 hours. The egg is spent, so dnd5e deletes it.
 */
export default class EggOfPrimalWater extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Throw the Egg",
      activationType: "action",
      activationCondition: "Throw the egg at a point you can see: it shatters into a pool of water up to 40 feet in diameter, the entrance to a 20-foot-deep demiplane of water. Anything left in the water when the pool vanishes is shunted out",
      overrideActivation: true,
      data: {
        range: feetRange("30"),
        target: targetPatch({
          type: "",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "radius", size: "20", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "hour", value: "24" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    const uses = itemUses(this, "1");
    return { ...uses, uses: { ...uses.uses, autoDestroy: true } };
  }

}
