import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";

/**
 * Dispelling Stone (Explorer's Guide to Wildemount): thrown up to 30 feet, it explodes in a
 * 10-foot-radius sphere on impact and is destroyed, ending every active spell of 5th level or lower
 * in the sphere. A placed sphere and a single use: as a wondrous item it keeps the spent use rather
 * than destroying itself.
 */
export default class DispellingStone extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Throw",
      activationType: "action",
      activationCondition: "Any active spell of 5th level or lower in the sphere ends",
      addItemConsume: true,
      data: {
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "", choice: false, special: "" },
          template: { count: "1", contiguous: false, type: "sphere", size: "10", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  // itemUses keeps the spent count on a character's record across re-imports
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", []);
  }

}
