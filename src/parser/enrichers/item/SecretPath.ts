import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Secret Path (Obojima: Tales from the Tall Grass): applied to a pair of boots, it makes their wearer
 * leave invisible tracks for 24 hours, which last a month and show only to a creature that sees
 * invisible things or has drunk a Pathseeking potion. Apply targets the boots (the parse targeted a
 * touched creature).
 */
export default class SecretPath extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Apply",
      activationType: "action",
      overrideActivation: true,
      activationCondition: "The tracks last one month, visible only with See Invisibility, Truesight or a Pathseeking potion",
      overrideTarget: true,
      noTemplate: true,
      data: {
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "A pair of boots",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "hour", value: "24" }),
      } as Partial<I5eActivity>,
    };
  }

}
