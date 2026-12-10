import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Diviner's Dice (The Griffon's Saddlebag: Book Two): once per dawn, an action rolls the three dice
 * and records the numbers (the item's 3 uses, each a recorded number, all lost at dawn). A reaction
 * adds or subtracts one recorded number to an attack roll or ability check made by you or a creature
 * within 60 feet, before the GM says whether it succeeds; each number is used once.
 */
export default class DivinersDice extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Alter Fate",
      activationType: "reaction",
      activationCondition: "When you or a creature you can see within 60 feet makes an attack roll or ability check: add or subtract one unused recorded number to its total, deciding before the GM says whether it succeeds",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        range: { value: "60", units: "ft", special: "", override: true },
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Roll the Dice", {
        activationType: "action",
        // restores the 3 recorded numbers the pool tracks
        charges: "-3",
        period: "dawn",
        condition: "Roll the three dice and record each number; you can't record numbers again until the next dawn, and unused numbers are lost at dawn",
        roll: { formula: "3d6", name: "Recorded Numbers" },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    // the dice start with no recorded numbers; a re-import keeps the count left (retainUseSpent) and
    // whether Roll the Dice was used (retainActivityUseSpent); the numbers themselves are by hand
    const uses = itemUses(this, "3", [{ period: "dawn", type: "loseAll" }]);
    return { ...uses, uses: { ...uses.uses, spent: 3 }, retainActivityUseSpent: true };
  }

}
