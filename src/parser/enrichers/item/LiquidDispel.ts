import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Liquid Dispel (Obojima: Tales from the Tall Grass): thrown at a creature, object or magical effect
 * within 30 feet, it ends any spell of 3rd level or lower on the target. Throw targets the creature or
 * object at 30 feet (the parse targeted a touched creature); ending the spells is by hand.
 */
export default class LiquidDispel extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Throw",
      overrideTarget: true,
      noTemplate: true,
      activationCondition: "Any spell of 3rd level or lower on the target (a creature, object or magical effect) ends",
      data: {
        range: feetRange("30"),
        target: targetPatch({
          type: "creatureOrObject",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
