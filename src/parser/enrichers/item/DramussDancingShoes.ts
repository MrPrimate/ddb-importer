import DDBEnricherData from "../data/DDBEnricherData";
import { optinSkillAdvantage } from "./_ItemActivities";

/**
 * Dramus's Dancing Shoes (The Griffon's Saddlebag: Book Two): Advantage on ability checks to dance
 * while wearing them, attuned or not (AC5e opt-ins on Acrobatics and Performance, or disabled effects
 * without AC5e). Attuned, a bard can use them as a spellcasting focus for bard spells. That split is
 * optional attunement: dnd5e applies an optionally attuned item's effects either way.
 */
export default class DramussDancingShoes extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      ...optinSkillAdvantage(
        "Dramus's Dancing Shoes: Dancing (Acrobatics)",
        "acr",
        "Acrobatics check made to dance",
        "Advantage on ability checks made to dance while wearing the shoes.",
      ),
      ...optinSkillAdvantage(
        "Dramus's Dancing Shoes: Dancing (Performance)",
        "prf",
        "Performance check made to dance",
        "Advantage on ability checks made to dance while wearing the shoes.",
      ),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.attunement", "optional");
      },
    };
  }

}
