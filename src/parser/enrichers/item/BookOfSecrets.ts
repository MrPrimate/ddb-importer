import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Book of Secrets (Where Evil Lives): an hour of study finds a secret about a public figure of your
 * choice, if the GM decides there is one; after ten secrets the book holds no more of use, so it has
 * 10 uses with no recovery and is kept once they are spent. Only a found secret spends a use.
 */
export default class BookOfSecrets extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Find a Secret",
      activationType: "hour",
      activationValue: 1,
      activationCondition: "Study the book for 1 uninterrupted hour: a secret about an important public figure of your choice, if the GM determines they have one; revealing it to them gives +5 on Charisma checks to influence them for 24 hours. Refund the use from the chat card if they have none",
      overrideActivation: true,
      addItemConsume: true,
      targetSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "10");
  }

}
