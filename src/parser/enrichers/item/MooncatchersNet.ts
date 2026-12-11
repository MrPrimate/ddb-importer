import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemFeature } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Mooncatcher's Net (Book of Ebon Tides): a +1 net (DDB's attack and its DC 16 escape check stay).
 * Dragged through dark water it harvests 1d4 memory fragments, each rolled on a d10 table, and moving
 * each into a container takes a DC 15 Dexterity (Sleight of Hand) check or the fragment is lost.
 */
export default class MooncatchersNet extends DDBEnricherData {

  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const transfer = itemCheck("Transfer a Fragment", {
      ability: "dex",
      skill: "slt",
      dc: "15",
      activationType: "special",
      condition: "Move one memory fragment from the net into a suitable container; on a failure it is lost",
      self: true,
    });
    // the net's thrown range would otherwise merge in beside self
    foundry.utils.setProperty(transfer, "overrides.data.range.long", null);
    return [
      itemFeature("Harvest Memories", {
        condition: "Drag the net through dark water; roll a d10 on the table for each fragment",
        roll: activityRoll({ formula: "1d4", name: "Memory Fragments" }),
      }),
      transfer,
    ];
  }

}
