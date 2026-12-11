import DDBEnricherData from "../data/DDBEnricherData";
import { permanentDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/** Cloak of Many Fashions: the official Use, a Bonus Action that changes the cloak's style until changed again. */
export default class CloakOfManyFashions extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      rangeSelf: true,
      name: "Use",
      data: {
        duration: permanentDuration(),
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "The Cloak of Many Fashions",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

}
