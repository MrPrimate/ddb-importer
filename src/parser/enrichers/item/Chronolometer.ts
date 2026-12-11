import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRoll, feetRange, limitedUses } from "../data/ActivityShapes";

/**
 * Chronolometer (Acquisitions Incorporated, a component of the Orrery of the Wanderer): +1 to
 * Intelligence saving throws (DDB's modifier) and a language chosen at first attunement (by hand).
 * Time Bandit and Fate Swap are each once per dawn, so each has its own use and the item keeps none:
 * Time Bandit rolls a d6 at the start of your turn (1-3: an extra action and double speed this turn;
 * 4-6: reroll the next failed save, attack roll or check), Fate Swap is a reaction giving a creature
 * within 30 feet that takes damage an extra action or an immediate one.
 */
export default class Chronolometer extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Time Bandit", {
        period: "dawn",
        condition: "At the start of your turn. 1-3: an additional action and double speed until the end of the turn; 4-6: reroll your next failed saving throw, attack roll or ability check and take either result",
        roll: activityRoll({ formula: "1d6", name: "Time Bandit" }),
      }),
      itemFeature("Fate Swap", {
        activationType: "reaction",
        period: "dawn",
        targetCreature: true,
        range: feetRange("30"),
        condition: "A creature you can see within 30 feet takes damage: it gains an additional action on its turn, or takes an action immediately",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: limitedUses({ max: "" }) };
  }

}
