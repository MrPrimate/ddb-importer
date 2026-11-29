import DDBEnricherData from "../data/DDBEnricherData";
import { optinSkillAdvantage } from "./_ItemActivities";

/**
 * Ring of Truth Telling (Waterdeep: Dragon Heist): Advantage on Wisdom (Insight) checks to determine
 * whether someone is lying to you, an AC5e opt-in (or a disabled effect to enable without AC5e).
 */
export default class RingOfTruthTelling extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage("Ring of Truth Telling", "ins", "To tell whether someone is lying to you", "Advantage on Wisdom (Insight) checks to determine whether someone is lying to you.");
  }

}
