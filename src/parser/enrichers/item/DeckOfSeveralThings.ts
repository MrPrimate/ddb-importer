import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Deck of Several Things (Lost Laboratory of Kwalish): a deck whose cards' effects are text, as the
 * Deck of Many Things. The parsed utility is the description line; the 30-foot radius and the hour
 * it took from the card rules are cleared.
 */
export default class DeckOfSeveralThings extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Draw a Card",
      noTemplate: true,
      data: {
        target: { override: true, affects: { type: "", count: "", choice: false, special: "" }, template: { type: "", size: "", units: "ft", count: "", contiguous: false } },
        duration: instantDuration(),
      },
    };
  }

}
