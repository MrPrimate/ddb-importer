import DDBEnricherData from "../data/DDBEnricherData";
import { optinSkillAdvantage } from "./_ItemActivities";

/**
 * Knave's Eye Patch (Waterdeep: Dragon Heist): Advantage on Wisdom (Perception) checks that rely on
 * sight, an AC5e opt-in (or a disabled effect to enable without AC5e). The Sunlight Sensitivity
 * immunity and the protection from mind reading and telepathy are text.
 */
export default class KnavesEyePatch extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage("Knave's Eye Patch", "prc", "A Perception check that relies on sight", "Advantage on Wisdom (Perception) checks that rely on sight.");
  }

}
