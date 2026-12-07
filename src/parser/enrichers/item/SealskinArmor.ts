import DDBEnricherData from "../data/DDBEnricherData";
import { optinCheckAdvantage, optinSaveAdvantage } from "./_ItemActivities";

/**
 * Sealskin Armor (Northlands Worldbook), the root and each "Sealskin <armor>" record. DDB's Swim Speed
 * equal to your Speed stands. Advantage on checks and saves to avoid or end the Grappled condition is
 * an AC5e opt-in on saves and on Strength and Dexterity checks, with disabled fallbacks to enable for
 * such a roll; DDB's own modifiers grant it on every Strength and Dexterity save, which the parse
 * leaves out.
 */
export default class SealskinArmor extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get effects(): IDDBEffectHint[] {
    const when = "a roll to avoid or end the Grappled condition";
    const description = "While wearing sealskin armor you have Advantage on ability checks and saving throws to avoid or end the Grappled condition.";
    return [
      ...optinSaveAdvantage("Sealskin Armor: Slippery (Saves)", when, description),
      ...optinCheckAdvantage("Sealskin Armor: Slippery (Checks)", ["str", "dex"], when, description),
    ];
  }

}
