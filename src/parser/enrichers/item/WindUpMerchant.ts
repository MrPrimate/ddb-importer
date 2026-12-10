import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Wind-Up Merchant (The Griffon's Saddlebag: Book Two): an action winds the toy (Wind Up), which
 * prints three magic items and their costs (3d12 on the description's table, the GM rerolling
 * duplicates) and animates for 5 minutes; it can't be wound again for 24 hours (a use back each day).
 * While it is animated, an action buys a listed item with coins in its belly (Buy an Item); the
 * purchase vanishes after 24 hours or when sold.
 */
export default class WindUpMerchant extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Wind Up",
      activationType: "action",
      activationCondition: "Turn the crank: the toy prints three magic items from its table (roll each d12, rerolling duplicates at the GM's discretion) and animates. It can't be wound up again until 24 hours have passed",
      addActivityConsume: true,
      targetType: "self",
      data: {
        uses: { spent: 0, max: "1", recovery: [{ period: "day", type: "recoverAll", formula: "" }] },
        roll: { prompt: false, visible: true, formula: "3d12", name: "Items Listed" },
        range: { override: true, value: null, units: "self", special: "" },
        duration: activityDuration({ units: "minute", value: "5", special: "Or until every listed item is bought" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Buy an Item", {
        activationType: "action",
        condition: "While the toy is animated, deposit coins in its belly and name a listed item: if they cover its cost, it appears in your hand or at your feet and the coins are spent. It disappears after 24 hours, or early if you try to sell or trade it",
      }),
    ];
  }

}
