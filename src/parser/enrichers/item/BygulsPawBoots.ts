import DDBEnricherData from "../data/DDBEnricherData";
import { optinSkillAdvantage } from "./_ItemActivities";

/**
 * Bygul's Paw Boots (Northlands Worldbook): Advantage on Strength (Athletics) checks to climb, as an
 * opt-in. Ignoring snow and ice Difficult Terrain and passing Acrobatics checks against Prone are by
 * hand.
 */
export default class BygulsPawBoots extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "Bygul's Paw Boots: Climbing",
      "ath",
      "A Strength (Athletics) check to climb",
      "Advantage on Strength (Athletics) checks to climb. You move through Difficult Terrain caused by snow or ice without spending extra movement, and automatically pass Dexterity (Acrobatics) checks to avoid having the Prone condition.",
    );
  }

}
