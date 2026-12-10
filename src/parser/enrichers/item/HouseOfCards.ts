import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * House of Cards (The Book of Many Things): as an action, for the deck's use per dawn, the cards
 * become a shelter fitting a 40-foot cube centred within 30 feet (AC 15, 50 hit points, immune to
 * poison and psychic damage) for 24 hours; Dismiss Shelter is an action.
 */
export default class HouseOfCards extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Build Shelter",
      activationCondition: "While holding the deck: one door and up to four windows only you can open; a comfortable temperature inside",
      targetType: "space",
      noTemplate: true,
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        duration: activityDuration({ units: "hour", value: "24" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [itemFeature("Dismiss Shelter", { activationType: "action", condition: "The shelter becomes a deck of cards in your hand" })];
  }

}
