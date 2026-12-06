import DDBEnricherData from "../data/DDBEnricherData";
import { optinSkillAdvantage } from "./_ItemActivities";

/**
 * Flower of Foresight (Faster, Purple Worm! Everybody Dies, Vol. 1): DDB's Advantage on Initiative
 * stands. Advantage on rolls to find traps is an AC5e opt-in on Perception and Investigation checks,
 * or disabled effects without AC5e.
 */
export default class FlowerOfForesight extends DDBEnricherData {

  static WHEN = "A roll to find traps";

  override get effects(): IDDBEffectHint[] {
    const description = "Advantage on rolls to find traps.";
    return [
      ...optinSkillAdvantage("Flower of Foresight: Find Traps (Perception)", "prc", FlowerOfForesight.WHEN, description),
      ...optinSkillAdvantage("Flower of Foresight: Find Traps (Investigation)", "inv", FlowerOfForesight.WHEN, description),
    ];
  }

}
