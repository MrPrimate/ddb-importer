import DDBEnricherData from "../data/DDBEnricherData";
import { optinSkillAdvantage } from "./_ItemActivities";

/**
 * Demon Signet Ring (Where Evil Lives): Advantage on Charisma (Intimidation) checks made to influence
 * demons and gnolls while worn, an AC5e opt-in. DDB's parsed utility is kept.
 */
export default class DemonSignetRing extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "Demon Signet Ring: Intimidate Demons",
      "itm",
      "Intimidation check made to influence a demon or gnoll",
      "Advantage on Charisma (Intimidation) checks made to influence demons and gnolls.",
    );
  }

}
