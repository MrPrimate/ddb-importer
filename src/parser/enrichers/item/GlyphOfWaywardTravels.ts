import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Glyph of Wayward Travels (Faster, Purple Worm! Everybody Dies, Vol. 1): breaking the tile as a Bonus
 * Action in its linked teleportation circle teleports you to the circle's set destination, and the
 * tile crumbles on arrival: one use, which a wondrous item keeps once spent (DDB's parse spent nothing
 * and placed a 10-foot area).
 */
export default class GlyphOfWaywardTravels extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Break the Tile",
      activationType: "bonus",
      activationCondition: "Stand in the teleportation circle the tile is linked to: you are teleported to its predetermined location",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: instantDuration() },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
