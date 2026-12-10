import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemCheck, itemUses } from "./_ItemActivities";
import { feetRange } from "../data/ActivityShapes";

/**
 * Coin of Decisionry (Acquisitions Incorporated): a flip shows a d4 message. When a creature within
 * 10 feet flips it you can choose the result as a bonus action, which the parsed utility becomes
 * (it spends nothing), and the flipper spots it with a DC 13 Wisdom (Insight) check. Better Odds
 * (rank 3): an action, two flips and a DC 15 Intelligence (Arcana) check to learn the more
 * applicable result, once per dawn (the item's use).
 */
export default class CoinOfDecisionry extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Control the Result",
      noConsumeTargets: true,
      activationCondition: "A creature within 10 feet of you flips the coin",
      noTemplate: true,
      data: { range: feetRange("10") },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Flip the Coin", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        data: { roll: { formula: "1d4", name: "Decision", prompt: false, visible: true } },
      }),
      itemCheck("Spot the Manipulation", {
        ability: "wis", skill: "ins", dc: "13", activationType: "special",
        condition: "The creature flipping the coin, to detect your control",
      }),
      itemCheck("Better Odds", {
        ability: "int", skill: "arc", dc: "15", self: true, charges: "1",
        condition: "Flip the coin twice while pondering a plan; a success tells which result is more applicable",
      }),
    ];
  }

  // the once-per-dawn use the text gives; DDB's live record can leave it out
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
