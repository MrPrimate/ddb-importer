import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { selfRange } from "../data/ActivityShapes";

/**
 * Babble Pipes (One-Shot Wonders: Holiday Adventure Pack): once a day, an action; each creature in a
 * 30-foot Emanation that can hear makes a DC 12 Wisdom save or is Frightened for 1 minute (DDB's
 * save), taking the Dash action away from you each turn and repeating the save when it ends a turn
 * out of your sight. DDB's parse had no daily use.
 */
export default class BabblePipes extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Horrid Symphony",
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        range: selfRange(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "day", type: "recoverAll" }]);
  }

}
