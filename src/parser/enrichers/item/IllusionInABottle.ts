import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, activityRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Illusion in a Bottle (Obojima: Tales from the Tall Grass): poured out, an illusion of your choice
 * appears in its space for 1 hour, as if by Major Image (up to a 20-foot cube), and a creature that
 * examines it with an action sees through it on a DC 18 Intelligence (Investigation) check. Pour
 * places the cube; the illusion and the check are by hand.
 */
export default class IllusionInABottle extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Pour",
      activationCondition: "A creature examining the illusion with an action sees through it on a DC 18 Intelligence (Investigation) check",
      overrideTarget: true,
      data: {
        range: activityRange({ units: "spec", value: "", special: "Where the potion is poured" }),
        target: targetPatch({
          type: "",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "cube", size: "20", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "hour", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

}
