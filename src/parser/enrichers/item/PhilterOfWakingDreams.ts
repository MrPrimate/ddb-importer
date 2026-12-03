import { itemCheck } from "./_ItemActivities";
import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Philter of Waking Dreams (Book of Ebon Tides): the drinker can take no action for 1 round while
 * caught in the memory, and a DC 13 Wisdom (Insight) check notes its important details. Drinking takes
 * one from the stack and leaves the item at quantity 0, so the check stays on the sheet after the
 * last philter (as FollowUpConsumable).
 */
export default class PhilterOfWakingDreams extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Study the Dream", {
        ability: "wis",
        skill: "ins",
        dc: "13",
        activationType: "special",
        condition: "Note the details of importance in the waking dream: the people in it, their relationships and status, and where it is",
        self: true,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

}
