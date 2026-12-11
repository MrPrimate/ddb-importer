import { itemCheck, itemFeature } from "./_ItemActivities";
import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses } from "../data/ActivityShapes";

/**
 * No-Stones (The Griffon's Saddlebag: Book Two): a geode split in two halves, each usable once per
 * dawn (an activity with its own dawn use per half, in place of DDB's single item use). An action fixes a half against stone, natural metal or earth, projecting a map of
 * those surfaces within 120 feet, traps and gemstones glowing red (Project Map). It stays until you
 * speak the command word again as a bonus action, its surface moves or it bears over 100 pounds; a DC
 * 15 Strength check as an action pries it loose (Pry Loose). DDB's utility, a 120-foot area on one
 * use, is replaced.
 */
export default class NoStones extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      // each half has its own daily use
      ...["First Half", "Second Half"].map((half) => itemFeature(`Project Map (${half})`, {
        activationType: "action",
        condition: "Holding a half, speak the command word \"unturned\" and press its gem-encrusted side against a solid stone, natural metal or earthen surface: it fixes in place and projects a 3-foot map of the stone, metal and earth surfaces within 120 feet, with traps and gemstones as a red glow",
        period: "dawn",
        duration: { value: "", units: "spec", special: "Until you speak the command word again (a bonus action), its surface moves, or it holds more than 100 pounds" },
      })),
      itemCheck("Pry Loose", {
        ability: "str",
        dc: "15",
        condition: "A creature moves the fixed geode on a success, and the map vanishes",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    // the halves' dawn uses replace DDB's single item use
    return { retainActivityUseSpent: true, uses: limitedUses({ max: "" }) };
  }

}
