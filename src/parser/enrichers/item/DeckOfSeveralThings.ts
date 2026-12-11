import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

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
        target: targetPatch({
          type: "",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      },
    };
  }

}
