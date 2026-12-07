import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Spellwoven Robe (The Griffon's Saddlebag: Book One): while you wear it and no armor, your base Armor
 * Class is 10 + your spellcasting ability modifier: an unarmored AC formula, which dnd5e offers beside
 * the others and uses when it is the highest. Restyling it after casting a spell is description only.
 */
export default class SpellwovenRobe extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Spellwoven Robe: Arcane Weave",
      changes: [DDBEnricherData.ChangeHelper.acUnarmoredFormulaAddChange("10 + @attributes.spell.mod")],
      options: {
        transfer: true,
        description: "While you wear the robe and no armor, your base Armor Class is 10 + your spellcasting ability modifier.",
      },
    }];
  }

}
