import DDBEnricherData from "./DDBEnricherData";
import SpellListExtractor from "./SpellListExtractor";

export default class SpellListExtractorMixin extends DDBEnricherData {

  spellListExtractor: SpellListExtractor;

  constructor({ ddbEnricher }: { ddbEnricher: TDDBEnricher }) {
    super({ ddbEnricher });
    this.spellListExtractor = new SpellListExtractor({
      name: this.name,
      description: this.ddbParser.ddbDefinition.description,
      is2014: this.is2014,
      is2024: this.is2024,
      sourceId: foundry.utils.getProperty(this.ddbParser.ddbDefinition, "sourceId") as number,
    });
  }

  /**
   * Builds the spell list from the feature's table. A subclass list takes the subclass's
   * identifier, the one the actor's subclass carries, so dnd5e matches the two.
   */
  async generateSpellList(type = "class", name: string | null = null): Promise<void> {
    if (name) this.spellListExtractor.name = name;
    const subclassName = this.ddbParser?.subKlass;
    if (type === "subclass" && subclassName) {
      const identifier = this.subclassIdentifier(subclassName);
      // the other ruleset's printing of the subclass (The Undead's `the-undead` and `undead-patron`) can
      // share the journal, and its page is its own, not an earlier one of this list
      const otherRuleset = [true, false].map((is2014) => this.subclassIdentifier(subclassName, { is2014 }))
        .filter((id) => id !== identifier);
      this.spellListExtractor.identity = {
        identifier,
        earlierIdentifiers: this.subclassIdentifiers(subclassName).filter((id) => !otherRuleset.includes(id)),
        // SpellListExtractor adds the feature-name form, which can be the other printing's (Trickster)
        otherIdentifiers: otherRuleset,
      };
    }
    await this.spellListExtractor.generateSpellList(type);
  }

}
