import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemUses } from "./_ItemActivities";

/**
 * Cartographer's Map Case (Acquisitions Incorporated): imported as a wondrous item, not a
 * container (NON_CONTAINERS): a container cannot hold activities, and its storage is incidental.
 * Map of Shortcuts: an action and a DC 15 Wisdom (Perception) check, once per long rest; success
 * by 5 or more also gives Advantage on the next check to travel the mapped area within the hour
 * (by hand). Map of the Moment: the same check, usable again at dawn seven days later, which is
 * the item's 7 uses regaining one each dawn, all spent by a use (the Feather of Diatryma Summoning
 * precedent).
 */
export default class CartographersMapCase extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Map of Shortcuts", {
        ability: "wis", skill: "prc", dc: "15", self: true, period: "lr",
        condition: "A success reveals a shortcut that halves travel time; by 5 or more, Advantage on the next check to travel the mapped area within the hour",
      }),
      itemCheck("Map of the Moment", {
        ability: "wis", skill: "prc", dc: "15", self: true, charges: "@item.uses.max",
        condition: "A success finds a map with a landmark and the terrain within 1 mile of it; usable again at dawn seven days later",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "7", [{ period: "dawn", type: "formula", formula: "1" }]), retainActivityUseSpent: true };
  }

}
