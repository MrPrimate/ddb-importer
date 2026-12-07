import DDBEnricherData from "../data/DDBEnricherData";
import { optinSkillAdvantage } from "./_ItemActivities";

/**
 * Glove of the Grim Fandango (The Griffon's Saddlebag: Book One): proficiency with all Musical
 * Instruments (DDB's effect). Playing an instrument for at least 1 minute summons illusory musicians
 * (Spectral Musicians) who stay until you stop playing for 1 minute; while they accompany you, you have
 * Advantage on Charisma (Performance) checks (an AC5e opt-in, or a toggle) and +2 to your spell save DC
 * for Enchantment spells against targets that can hear you (text).
 */
export default class GloveOfTheGrimFandango extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Spectral Musicians",
      activationType: "special",
      activationCondition: "Play an instrument for at least 1 minute: illusory musicians accompany you until you stop playing for 1 minute. Your Enchantment spells' save DC is 2 higher against targets that can hear your performance",
      overrideActivation: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "Glove of the Grim Fandango: Spectral Musicians",
      "prf",
      "Performance check while accompanied by the spectral musicians",
      "Advantage on Charisma (Performance) checks while the spectral musicians accompany your playing.",
    );
  }

}
