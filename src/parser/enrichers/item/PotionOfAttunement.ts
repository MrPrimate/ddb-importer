import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Potion of Attunement (Obojima: Tales from the Tall Grass): as an action you pour a drop onto a
 * magic item that requires attunement and drink the rest, attuning to the item at once. The activity
 * targets that item; attuning it is by hand (the parse targeted a touched creature).
 */
export default class PotionOfAttunement extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Pour and Drink",
      activationType: "action",
      overrideActivation: true,
      activationCondition: "You attune to the item at once (it counts against your attunement limit)",
      overrideTarget: true,
      noTemplate: true,
      data: {
        target: {
          override: true,
          affects: { type: "object", count: "1", choice: false, special: "A magic item that requires attunement" },
          template: { contiguous: false, type: "", size: "", units: "ft", count: "" },
        },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
