import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemFeature, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Timepiece of Travel (Acquisitions Incorporated, a component of the Orrery of the Wanderer): +1 to
 * Dexterity saving throws (DDB's modifier), you always know north, and longstrider on yourself at
 * will. Turn-by-Turn Directions and Get Away From It All (teleport, an action) are each once per
 * dawn, so each has its own use and the item keeps none.
 */
export default class TimepieceOfTravel extends DDBEnricherData {

  static LONGSTRIDER = "Longstrider";

  static TELEPORT = "Teleport";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const activities = [
      itemFeature("Turn-by-Turn Directions", {
        period: "dawn",
        range: { value: "10", units: "mi" },
        condition: "Name a location within 10 miles known to a creature within 10 miles of it; a voice only you hear gives the safest, most direct route",
      }),
    ];
    if (!shipped.includes(TimepieceOfTravel.LONGSTRIDER)) activities.unshift(itemCast(TimepieceOfTravel.LONGSTRIDER));
    if (!shipped.includes(TimepieceOfTravel.TELEPORT)) activities.push(itemCast(TimepieceOfTravel.TELEPORT, { perPeriod: "dawn" }));
    return activities;
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastUses(data, {
      limited: [TimepieceOfTravel.TELEPORT],
      unlimited: [TimepieceOfTravel.LONGSTRIDER],
      period: "dawn",
    });
    setItemCastDetails(data, {
      [TimepieceOfTravel.LONGSTRIDER]: {
        range: { value: "", units: "self" },
        target: { affects: { count: "", type: "self", choice: false, special: "" }, template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" } },
      },
    });
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: { spent: 0, max: "", recovery: [] } };
  }

}
