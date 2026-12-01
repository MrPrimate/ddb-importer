import DDBEnricherData from "../data/DDBEnricherData";
import { optinCheckAdvantage } from "./_ItemActivities";

/**
 * Orb of the Veil (Explorer's Guide to Wildemount): Wisdom +2 (to 22) and darkvision +60 (DDB's
 * effect), and Advantage on Wisdom checks to find hidden doors and paths (an AC5e opt-in, or a
 * disabled effect without it). The curse (nonmagical flames within 30 feet go out, the bearer's fire
 * damage is halved) stays in the description utility, without the 30-foot template the parser read
 * from it.
 */
export default class OrbOfTheVeil extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      noTemplate: true,
      targetSelf: true,
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return optinCheckAdvantage(
      "Orb of the Veil: Hidden Ways",
      ["wis"],
      "Wisdom check to find hidden doors and paths",
      "While the orb is on your person, you have Advantage on Wisdom checks to find hidden doors and paths.",
    );
  }

}
