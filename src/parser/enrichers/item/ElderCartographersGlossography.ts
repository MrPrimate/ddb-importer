import DDBEnricherData from "../data/DDBEnricherData";
import { optinCheckAdvantage } from "./_ItemActivities";

/**
 * Elder Cartographer's Glossography (Acquisitions Incorporated): Advantage on Intelligence or
 * Wisdom checks related to geographical features or locations. An AC5e opt-in on those checks, and
 * without AC5e a disabled toggle; the parsed description utility stays.
 */
export default class ElderCartographersGlossography extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return optinCheckAdvantage(
      "Elder Cartographer's Glossography",
      ["int", "wis"],
      "A check related to geographical features or locations",
      "Advantage on Intelligence or Wisdom checks related to geographical features or locations.",
    );
  }

}
