import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemFeature, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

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
        range: { value: "5", units: "ft", special: "", override: true },
        duration: { value: "8", units: "hour", special: "", override: true },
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
        range: { value: "", units: "any" },
      }),
      itemFeature("Shuffling Stride", {
        type: teleport,
        activationType: "bonus",
        condition: "Throw a card to an unoccupied space and teleport there",
        charges: "1",
        range: { value: "60", units: "ft" },
      }),
      ...(shippedItemSpellNames(this).includes(DeckOfDimensions.SPELL) ? [] : [itemCast(DeckOfDimensions.SPELL, { charges: 3 })]),
    ];
  }

  /** Riffling Portal, built or shipped: 3 charges. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: DeckOfDimensions.SPELL, charges: 3 }]);
  }

}
