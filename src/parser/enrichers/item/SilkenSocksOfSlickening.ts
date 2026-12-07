import DDBEnricherData from "../data/DDBEnricherData";
import { dropCastFallbacks, ownUseCastFallbacks, setItemCastDetails } from "./_ItemActivities";

/**
 * Silken Socks of Slickening (The Griffon's Saddlebag: Book One): once per dawn (DDB's per-cast use),
 * grease at save DC 13, centered on a point within 5 feet of you. A Cast Grease utility on its own dawn
 * use stands in when the spell is missing.
 */
export default class SilkenSocksOfSlickening extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ownUseCastFallbacks([{ spell: "Grease", dc: 13, activation: { type: "action", value: 1, condition: "Centered on a point within 5 feet of you" } }]);
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      Grease: { dc: 13, range: { value: "5", units: "ft", special: "Centered on a point within 5 feet of you" } },
    });
    dropCastFallbacks(this, ["Grease"]);
  }

}
