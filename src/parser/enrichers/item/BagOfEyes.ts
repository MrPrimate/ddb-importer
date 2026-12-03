import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";

/**
 * Bag of Eyes (Where Evil Lives): the parsed action places an eyeball for 24 hours; seeing through
 * one is a second action. The eyeballs return to the bag, so nothing is spent.
 */
export default class BagOfEyes extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Place an Eyeball",
      activationType: "action",
      activationCondition: "Place an eyeball from the bag on a surface and speak the command word: it melds into the surface, invisible, with normal vision and darkvision 60 feet in every direction; up to five can be active, and after 24 hours each returns to the bag if the bag is on its plane (otherwise it is lost)",
      overrideActivation: true,
      noConsumeTargets: true,
      targetSelf: true,
      noTemplate: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("See Through an Eyeball", {
        activationType: "action",
        condition: "An active eyeball on your plane: you see as if in its space, with its darkvision, and are blind to your own senses; switching eyeballs takes an action, returning to your own senses none",
      }),
    ];
  }

}
