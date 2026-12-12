import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch, descriptionPatch } from "../data/ActivityShapes";

/**
 * A failed save pulls the flier to the ground for falling damage (1d6 per 10 feet, up to 20d6); a
 * success drops it halfway with no damage. The 1d6 part is per 10 feet fallen.
 */
export default class Plummet extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        description: descriptionPatch({
          chatFlavor: "Falling damage: 1d6 per 10 feet fallen (maximum 20d6). No damage on a success.",
        }),
        damage: damagePatch({ onSave: "none" }),
      },
    };
  }

}
