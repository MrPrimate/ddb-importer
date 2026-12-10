import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Fabulist Gem (The Book of Many Things): Counterfeit Coins, an action for the gem's use per dawn: up
 * to 100 gp of coins within 10 feet that vanish after an hour. Illusory Fashion, a bonus action at
 * will: change your clothing's and armor's appearance (it fails physical inspection).
 */
export default class FabulistGem extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Counterfeit Coins",
      activationCondition: "While wearing the gem: a pile worth no more than 100 gp in an unoccupied space within 10 feet; the coins vanish after 1 hour",
      targetType: "space",
      noTemplate: true,
      data: {
        range: { value: "10", units: "ft", special: "", override: true },
        duration: activityDuration({ units: "hour", value: "1" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Illusory Fashion", {
        activationType: "bonus",
        condition: "While wearing the gem: change the style, color and apparent quality of what you wear; it fails physical inspection",
      }),
    ];
  }

}
