import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityRoll, instantDuration, targetPatch, templatePatch, touchRange } from "../data/ActivityShapes";

/**
 * Bag of Cheer (Valda's Spire of Secrets: Player Pack 2): a Magic action pulls a present for another
 * creature, tailored to it (the GM decides or rolls the d10 Gifts table, worth up to 100 GP). Three
 * presents per dawn, the item's uses; DDB's parse gave it one.
 */
export default class BagOfCheer extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Pull a Present",
      activationType: "action",
      activationCondition: "Pull a present from the bag and give it to another creature: a gift tailored to it, worth up to 100 GP, chosen by the GM or rolled on the Gifts table. Presents pulled after the third are empty, well-decorated boxes",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        roll: activityRoll({ formula: "1d10", name: "Gift" }),
        range: touchRange(),
        duration: instantDuration(),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "recoverAll" }]);
  }

}
