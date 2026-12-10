import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Treasure Rat (Where Evil Lives): opening its cage makes it point at the nearest unattended magic
 * item within 30 feet for a minute; after pointing at one it refuses again until fed cheese worth
 * 10 gp, so it has one use with no recovery, spent only when it points and regained by feeding it.
 */
export default class TreasureRat extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Open the Cage",
      activationType: "action",
      activationCondition: "The rat points at the nearest magic item within 30 feet that isn't worn or carried by another creature, for 1 minute or until you shut the cage. Refund the use from the chat card if there was no item to point at",
      overrideActivation: true,
      addItemConsume: true,
      targetSelf: true,
      noTemplate: true,
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Feed the Rat Cheese", {
        condition: "Once the rat has pointed at a magic item: feed it a piece of cheese worth at least 10 gp so it will point again",
        charges: "-min(1, @item.uses.spent)",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
