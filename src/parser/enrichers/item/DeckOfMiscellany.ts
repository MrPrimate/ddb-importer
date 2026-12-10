import DDBEnricherData from "../data/DDBEnricherData";
import { permanentDuration } from "../data/ActivityShapes";

/**
 * Deck of Miscellany (The Book of Many Things): thirty-two cards, each drawn (your choice) as an
 * action and thrown within 5 feet, where it permanently becomes the item on its face (the table stays
 * in the description). The parse gave one use; the deck's uses are its 32 cards, never recovered.
 */
export default class DeckOfMiscellany extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Draw a Card",
      activationCondition: "Choose a card and throw it to an unoccupied space within 5 feet: it becomes the item on its face",
      targetType: "space",
      noTemplate: true,
      data: {
        range: { value: "5", units: "ft", special: "", override: true },
        duration: permanentDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      retainUseSpent: true,
      uses: { spent: 0, max: "32", recovery: [], autoDestroy: false },
    };
  }

}
