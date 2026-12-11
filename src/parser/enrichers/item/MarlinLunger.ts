import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { feetRange } from "../data/ActivityShapes";

/**
 * Marlin Lunger (The Griffon's Saddlebag: Book Two): DDB's +1 rapier, which ignores the drawbacks of
 * underwater fighting. Once on each of your turns when you attack with it underwater, you can glide
 * up to 15 feet through the water as part of that action, just before or after the attack.
 */
export default class MarlinLunger extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Glide", {
        condition: "Once on each of your turns, when you attack with the rapier while underwater: glide up to 15 feet through the water, immediately before or after the attack. You don't suffer the drawbacks of underwater fighting with it",
        range: feetRange("15"),
      }),
    ];
  }

}
