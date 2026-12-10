import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemFeature, itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Infernal Puzzle Box: a creature that spends 1 hour holding the box makes a DC 30 Intelligence
 * (Investigation) check to learn its trick; failing by 5 or more forces a DC 18 Wisdom save, 12d6
 * psychic or half on a success. Once it knows the trick it opens the box as an action. The parser
 * builds only the save, against one creature for an hour, with no half damage; it is the Puzzle
 * Backlash on the solver.
 */
export default class InfernalPuzzleBox extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Solve the Puzzle", {
        ability: "int",
        skill: "inv",
        dc: "30",
        activationType: "hour",
        self: true,
        condition: "Spend 1 hour holding the box while trying to open it; a success learns the trick to opening it",
      }),
      itemProperty("Puzzle Backlash", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], formula: "18" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 12, denomination: 6, types: ["psychic"] })],
        onSave: "half",
        selfTarget: true,
        condition: "When your check to solve the puzzle fails by 5 or more",
        noeffect: true,
        data: { duration: instantDuration() },
      }),
      itemFeature("Open the Box", {
        activationType: "action",
        condition: "Once you know this box's trick",
      }),
    ];
  }

}
