import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { activityRange } from "../data/ActivityShapes";

/**
 * Cloud-Touched Boomerang (Obojima: Tales from the Tall Grass): you can activate its swirling vortex
 * whenever you attack with it; on a hit the target makes a DC 12 Strength save or falls Prone.
 * Swirling Vortex is that save after a hit, in place of the parse's save as an action.
 */
export default class CloudTouchedBoomerang extends DDBEnricherData {

  static VORTEX = "Swirling Vortex";

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(CloudTouchedBoomerang.VORTEX, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], dc: "12" },
        condition: "You hit a creature with the boomerang after activating its vortex for the attack",
        range: activityRange({ units: "spec", value: "", special: "The creature hit" }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Prone",
        activityMatch: CloudTouchedBoomerang.VORTEX,
        statuses: ["Prone"],
        options: { transfer: false, durationSeconds: null },
      },
    ];
  }

}
