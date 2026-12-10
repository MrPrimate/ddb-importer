import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration, activityRange } from "../data/ActivityShapes";

/**
 * Bramble Buckler (The Griffon's Saddlebag: Book Two): once per dawn, an action doffs the shield
 * into a 20-foot by 15-foot area of thorns at your feet with spike growth's effect (2d4 piercing per
 * 5 feet moved, by hand), without concentration, for 10 minutes. An action within 5 feet ends it.
 */
export default class BrambleBuckler extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Thorn Field",
      activationCondition: "Speak the command word and touch the shield to the ground at your feet: it recreates spike growth without concentration",
      overrideActivation: true,
      addItemConsume: true,
      overrideTemplate: true,
      data: {
        range: activityRange({ units: "self", value: "" }),
        duration: activityDuration({ units: "minute", value: "10", concentration: false }),
        target: {
          override: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "1", contiguous: false, type: "line", size: "20", width: "15", height: "", units: "ft" },
        },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
