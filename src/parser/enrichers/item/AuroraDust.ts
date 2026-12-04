import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";

/**
 * Aurora Dust (The Griffon's Saddlebag: Book Two): a bag of 1d6 + 4 pinches, one sprinkled over an
 * open flame as an action, colouring it for the flame's duration (up to 24 hours). The pinches are
 * the item's uses, set to the most a bag holds: lower the maximum to the rolled count by hand.
 */
export default class AuroraDust extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Sprinkle a Pinch",
      addItemConsume: true,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "10");
  }

}
