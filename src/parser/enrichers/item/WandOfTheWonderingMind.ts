import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange } from "../data/ActivityShapes";

/**
 * Wand of the Wondering Mind (Dr Dhrolin's Dictionary of Dinosaurs): DDB's 3 charges and DC 12
 * Wisdom save stand, but the save targets one beast you can see within 40 feet, not a 40-foot
 * radius. On a failure you roll twice on the book's behaviour table and pick one.
 */
export default class WandOfTheWonderingMind extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationCondition: "A beast you can see. On a failure, roll two dice on the Behaviour Table and pick the result it follows",
      overrideActivation: true,
      targetType: "creature",
      noTemplate: true,
      data: {
        range: feetRange("40"),
        target: {
          override: true,
          affects: { count: "1", type: "creature", choice: false, special: "One beast" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      } as Partial<I5eActivity>,
    };
  }

}
