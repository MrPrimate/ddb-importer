import DDBEnricherData from "../data/DDBEnricherData";
import { optinSkillAdvantage } from "./_ItemActivities";

/**
 * Bark Armor (Obojima: Tales from the Tall Grass): while you wear it, Stealth checks made in wooded
 * areas have Advantage: an AC5e opt-in, with a disabled fallback to enable in the woods.
 */
export default class BarkArmor extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "Bark Armor",
      "ste",
      "A Stealth check made in a wooded area",
      "Advantage on Dexterity (Stealth) checks made in wooded areas while you wear the armor.",
    );
  }

}
