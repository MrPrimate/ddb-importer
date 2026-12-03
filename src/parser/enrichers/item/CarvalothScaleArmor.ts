import DDBEnricherData from "../data/DDBEnricherData";
import { optinSkillAdvantage } from "./_ItemActivities";

/**
 * Carvaloth Scale Armor, in the Player Pack (150, 2014 rules) and the Campaign Guide (208, 2024
 * rules). In the Player Pack, Advantage on Stealth checks to hide from sight is an AC5e opt-in; in the
 * Campaign Guide it is every Stealth check, DDB's own change. Disadvantage on others' Perception checks
 * to see you has no dnd5e or AC5e target and stays in the description.
 */
export default class CarvalothScaleArmor extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    if (!this.is2014) return [];
    return optinSkillAdvantage(
      "Carvaloth Scale Armor: Camouflage",
      "ste",
      "Stealth check made to hide from sight",
      "Advantage on Dexterity (Stealth) checks made to hide from sight, as the armor's color shifts to camouflage you.",
    );
  }

}
