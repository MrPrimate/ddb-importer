import { itemFeature } from "./_ItemActivities";
import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration, targetPatch } from "../data/ActivityShapes";

/**
 * Sword of the Planes (The Book of Many Things), the root and its swords (exact-name hints: " of the
 * Planes" would catch the Amulet of the Planes): +3 (DDB's); as an action, for the sword's use per
 * dawn, slice a rift to another plane in an unoccupied space within 5 feet, up to 10 feet high and
 * wide, lasting a minute.
 */
export default class SwordOfThePlanes extends DDBEnricherData {

  /** The parse gave the sword's attack the rift's minute. */
  override get activity(): IDDBActivityData {
    return { data: { duration: instantDuration() } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    // the ammunition-typed root has no item uses to spend
    if (this.data.type !== "weapon") return [];
    const rift = itemFeature("Planar Rift", {
      activationType: "action",
      condition: "Choose another plane (and, at the DM's discretion, a destination there): a rift up to 10 feet high and wide; anything entering it is transported",
      charges: "1",
      range: { value: "5", units: "ft" },
      duration: { value: "1", units: "minute" },
    });
    // an unoccupied space, not the wielder
    rift.build = { ...rift.build, targetOverride: targetPatch({
      type: "space",
      count: "1",
      choice: false,
      template: {},
      override: true,
    }) as IDDBActivityBuild["targetOverride"] };
    return [rift];
  }

}
