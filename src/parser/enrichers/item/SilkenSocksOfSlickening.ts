import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";

/**
 * Silken Socks of Slickening (The Griffon's Saddlebag: Book One): once per dawn (DDB's per-cast use),
 * grease at save DC 13, centered on a point within 5 feet of you.
 */
export default class SilkenSocksOfSlickening extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      Grease: { dc: 13, range: { value: "5", units: "ft", special: "Centered on a point within 5 feet of you" } },
    });
  }
}
