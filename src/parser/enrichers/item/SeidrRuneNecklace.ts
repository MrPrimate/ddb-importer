import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRoll, specialDuration } from "../data/ActivityShapes";

/**
 * Seidr Rune Necklace (Northlands Worldbook). Read the Runes (once per dawn): name an individual you
 * know and a kind of situation, and the GM says whether they will meet it today; for the rest of the
 * day you know when they are in it. Influence Fate: as a Reaction during that situation, add or
 * subtract 1d10 from a die roll they just made.
 */
export default class SeidrRuneNecklace extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Read the Runes", {
        activationType: "action",
        period: "dawn",
        condition: "Choose an individual you are familiar with and a type of situation: battle, diplomacy, trade, trickery or other",
        duration: specialDuration("The rest of the day"),
      }),
      itemFeature("Influence Fate", {
        activationType: "reaction",
        condition: "The individual you read makes a die roll during the foreseen situation: add or subtract the 1d10 from it",
        targetCreature: true,
        rangeSpecial: "The individual you read",
        roll: activityRoll({ formula: "1d10", name: "Influence Fate" }),
      }),
    ];
  }

}
