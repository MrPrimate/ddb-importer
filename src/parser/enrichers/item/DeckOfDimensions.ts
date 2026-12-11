import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, setItemCastCharges } from "./_ItemActivities";
import { activityDuration, activityRange, feetRange } from "../data/ActivityShapes";

/**
 * Deck of Dimensions (The Book of Many Things): 6 charges (1d6 at dawn, DDB's). Marked Card, a bonus
 * action for a charge: place a card within 5 feet; once within 24 hours, Return to the Card (an
 * action teleport to it; the card returns after 8 hours). Riffling Portal: arcane gate for 3 charges.
 * Shuffling Stride, a bonus action for a charge: teleport to a space within 60 feet.
 */
export default class DeckOfDimensions extends DDBEnricherData {

  static SPELL = "Arcane Gate";

  override get activity(): IDDBActivityData {
    return {
      name: "Marked Card",
      activationCondition: "While holding the deck: place a card in an unoccupied space within 5 feet; use Return to the Card within 24 hours (it returns to the deck after 8)",
      targetType: "space",
      noTemplate: true,
      data: {
        range: feetRange("5"),
        duration: activityDuration({ units: "hour", value: "8" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const teleport = DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
    return [
      itemFeature("Return to the Card", {
        type: teleport,
        activationType: "action",
        condition: "Once within 24 hours of marking it: speak the card's name and teleport to the nearest unoccupied space to it",
        range: activityRange({ units: "any", value: "" }),
      }),
      itemFeature("Shuffling Stride", {
        type: teleport,
        activationType: "bonus",
        condition: "Throw a card to an unoccupied space and teleport there",
        charges: "1",
        range: feetRange("60"),
      }),
    ];
  }

  /** Riffling Portal, DDB's item spell or the one read from the description: 3 charges. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: DeckOfDimensions.SPELL, charges: 3 }]);
  }

}
