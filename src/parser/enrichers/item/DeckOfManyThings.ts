import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

export default class DeckOfManyThings extends DDBEnricherData {

  // a card's wishes are a draw's result, not a spell the deck casts
  override get noDescriptionSpells(): boolean {
    return true;
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Draw Cards",
      activationType: "special",
      noConsumeTargets: true,
      noTemplate: true,
      rangeSelf: true,
      targetType: "self",
      activationCondition:
        "Declare the number of cards first; resolve each draw and its consequences using the source table. No more than 1 hour between draws.",
      data: this.is2014 ? {} : { roll: activityRoll({ formula: "1d100", name: "Card Draw" }) },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Check Deck Size", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "Once when found: 01-75 means thirteen cards; 76-100 means twenty-two",
        data: { roll: activityRoll({ formula: "1d100", name: "Deck Size" }) },
      }),
    ];
  }

}
