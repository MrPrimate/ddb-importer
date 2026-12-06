import DDBEnricherData from "../data/DDBEnricherData";
import { optinSkillAdvantage } from "./_ItemActivities";

/**
 * Collar of the Cat (Heliana's Guide to Monster Hunting: Part 2), a socketed augment: Advantage on
 * checks to maintain your footing, as an AC5e opt-in on Acrobatics (a disabled transfer effect to
 * enable without AC5e), and subtracting up to 20 feet from a fall (described). DDB's description-only
 * utility stands.
 */
export default class CollarOfTheCat extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "Collar of the Cat",
      "acr",
      "A check to maintain your footing",
      "Advantage on checks made to maintain your footing. When you fall, subtract up to 20 feet from the fall when calculating falling damage.",
    );
  }

}
