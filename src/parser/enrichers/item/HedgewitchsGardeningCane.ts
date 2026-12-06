import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";

/**
 * Hedgewitch's Gardening Cane (The Griffon's Saddlebag: Book Two): a walking stick whose bottom an
 * action reshapes into a broom, a hoe, a rake, a shovel, or back into a cane. The cane stays the
 * staff it is (a utility, not a transform: only its tip changes, and it is still a weapon).
 */
export default class HedgewitchsGardeningCane extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Reshape the Tip", {
        activationType: "action",
        condition: "While holding the cane, tap it against the ground: its bottom becomes a broom, a hoe, a rake, a shovel, or a normal cane again (your choice)",
      }),
    ];
  }

}
