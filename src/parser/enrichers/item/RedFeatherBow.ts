import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Red-Feather bows (Humblewood Campaign Setting): +1 (DDB's), 3 charges regaining 1d3 at dawn
 * (DDB's), and when you fire an arrow a bonus action and a charge let you see from where it lands,
 * or through the eyes of the creature it strikes, for 1 minute. The parser reads that minute onto
 * the attack, which is instantaneous.
 */
export default class RedFeatherBow extends DDBEnricherData {

  static FEATURE = "See Through the Arrow";

  override get activity(): IDDBActivityData | null {
    if (this.data.type !== "weapon") return null;
    return {
      primaryOnly: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(RedFeatherBow.FEATURE, {
        activationType: "bonus",
        condition: "When you fire an arrow from this bow; if the arrow strikes a creature you see what it sees",
        charges: "1",
        duration: activityDuration({ units: "minute", value: "1" }),
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
