import utils from "../../lib/Utils";
import { DICTIONARY } from "../../config/_module";
import DDBDataUtils from "./DDBDataUtils";

/** The species a racial trait belongs to, as DDBRace describes it. */
type TLineageSpecies = { baseRaceName?: string | null; is2014?: boolean } | null | undefined;

/**
 * The 2024 species lineage traits that carry their choice themselves (Elven Lineage, Gnomish
 * Lineage, Fiendish Legacy, Draconic Ancestry, Giant Ancestry;
 * DICTIONARY.parsing.speciesLineageChoiceTraits), as dnd5e's species content models them: the
 * species grants the trait, the trait offers its lineages through an ItemChoice, and each lineage is
 * a `lineage` race feature of its own.
 */
export default class SpeciesLineage {

  /** The trait's name without DDB's trailing pick in parentheses or stray spaces. */
  static #traitName(name: string | null | undefined): string {
    return utils.nameString(`${name ?? ""}`).split("(")[0].trim();
  }

  /**
   * Whether a species is one the lineage choice traits are shaped for: a 2024 species whose DDB
   * base race is a listed trait's species (the PHB and WoW Elf, Gnome and Tiefling, the PHB
   * Dragonborn and Goliath, and other 2024 books' "Elf", "Gnome" or "Dragonborn", whether or not
   * they have the trait). Such species match trait documents by DDB id only, and a munch of one
   * retires its group's per-lineage species and superseded option documents.
   */
  static isLineageSpecies(species: TLineageSpecies): boolean {
    if (!species || species.is2014 !== false) return false;
    return Object.values(DICTIONARY.parsing.speciesLineageChoiceTraits)
      .some((config) => config.species === species.baseRaceName);
  }

  /**
   * Whether a racial trait (by name) of the given species is a lineage trait that carries its own
   * lineage choice: a listed trait of the 2024 species it is listed for. Other species reusing the
   * trait name keep their choice as DDB ships it.
   */
  static isChoiceTrait(name: string | null | undefined, species: TLineageSpecies): boolean {
    const traitName = SpeciesLineage.#traitName(name);
    if (!species || species.is2014 !== false) return false;
    if (!Object.hasOwn(DICTIONARY.parsing.speciesLineageChoiceTraits, traitName)) return false;
    return DICTIONARY.parsing.speciesLineageChoiceTraits[traitName].species === species.baseRaceName;
  }

  /**
   * The lineage choice trait whose spells a DDB "... Spells" companion trait records ("Elven Lineage
   * Spells" for Elven Lineage), else null. DDB keeps the spellcasting ability pick and the granted
   * spells on that companion, which is never imported as an item.
   */
  static spellsTraitParent(name: string | null | undefined, species: TLineageSpecies): string | null {
    const traitName = SpeciesLineage.#traitName(name);
    if (!traitName.endsWith(" Spells")) return null;
    const parent = traitName.slice(0, -" Spells".length).trim();
    return SpeciesLineage.isChoiceTrait(parent, species) ? parent : null;
  }

  /**
   * Whether a document belongs to the retired per-lineage species model, which built each lineage
   * as a species of its own ("Elf (Drow)") and flagged it and its traits `isLineage`.
   */
  static isRetiredDocument(doc: { flags?: Record<string, any> } | null | undefined): boolean {
    return doc?.flags?.ddbimporter?.isLineage === true;
  }

  /**
   * The option documents a lineage document replaces: an earlier munch built the options of a
   * lineage choice trait under DDB's names ("Draconic Ancestry: Black Dragon"), and the lineage
   * document ("Black Dragon Ancestor") is the same DDB option of the same trait under its book name,
   * so it becomes a new document beside the old one.
   */
  static supersededOptionDocuments<T extends { flags?: Record<string, any> }>(documents: T[]): T[] {
    const optionKey = (doc: T): string | null => {
      const flags = doc.flags?.ddbimporter;
      const optionId = foundry.utils.getProperty(flags ?? {}, "dndbeyond.choice.optionId");
      if (!flags?.id || optionId === undefined || optionId === null || optionId === "") return null;
      return `${flags.id}|${optionId}|${Boolean(flags.is2014)}`;
    };
    const lineageKeys = new Set(documents
      .filter((doc) => SpeciesLineage.isOptionDocument(doc))
      .map(optionKey)
      .filter((key): key is string => key !== null));
    return documents.filter((doc) => {
      if (SpeciesLineage.isOptionDocument(doc)) return false;
      const key = optionKey(doc);
      return key !== null && lineageKeys.has(key);
    });
  }

  /** DDB's name for the companion trait that records a lineage choice trait's spells. */
  static spellsTraitName(traitName: string | null | undefined): string {
    return `${SpeciesLineage.#traitName(traitName)} Spells`;
  }

  /**
   * Whether a built document is the picked option of a lineage choice trait (a Drow document from
   * Elven Lineage). DDBChoiceFeature flags those options `lineageOption` as it builds them.
   */
  static isOptionDocument(doc: { flags?: Record<string, any> } | null | undefined): boolean {
    return doc?.flags?.ddbimporter?.lineageOption === true;
  }

  /**
   * The book's name for a lineage option from DDB's label: the trailing "Lineage" or "Legacy" is
   * dropped ("Drow Lineage" is Drow, "Abyssal Legacy" is Abyssal, "Rock Gnome" stays), DDB's
   * misspellings are corrected ("Cthonic" is Chthonic), and the trait's `optionNameSuffix` is added
   * ("Black Dragon" of Draconic Ancestry is the Black Dragon Ancestor).
   */
  static optionName(label: string | null | undefined, traitName?: string | null): string {
    const name = utils.nameString(`${label ?? ""}`).trim().replace(/\s+(?:Lineage|Legacy)$/i, "")
      .split(/(\s+)/)
      .map((word) => DICTIONARY.parsing.speciesLineageOptionNameFixes[word] ?? word)
      .join("");
    const suffix = traitName ? SpeciesLineage.#config(traitName)?.optionNameSuffix : undefined;
    return suffix && !name.toLowerCase().endsWith(suffix.toLowerCase()) ? `${name}${suffix}` : name;
  }

  /** The lineage choice trait's entry in DICTIONARY.parsing.speciesLineageChoiceTraits, if listed. */
  static #config(traitName: string | null | undefined) {
    const name = SpeciesLineage.#traitName(traitName);
    return Object.hasOwn(DICTIONARY.parsing.speciesLineageChoiceTraits, name)
      ? DICTIONARY.parsing.speciesLineageChoiceTraits[name]
      : undefined;
  }

  /**
   * The index of the lineage row ("Drow", "Chthonic") a DDB option label ("Drow Lineage", "Cthonic
   * Legacy") or species name ("Elf (Drow)") names, or -1. Tried in turn: the book name equal to the
   * row, the label containing the row's name, and one word within one edit of a single-word row (DDB
   * spells some labels differently from the table).
   */
  static rowIndex(rowNames: string[], label: string): number {
    const names = rowNames.map((name) => utils.nameString(name).trim().toLowerCase());
    const optionName = SpeciesLineage.optionName(label).toLowerCase();
    const lowerLabel = utils.nameString(label).trim().toLowerCase();
    const words = lowerLabel.split(/[^a-z]+/).filter((word) => word !== "");
    const tests: ((name: string) => boolean)[] = [
      (name) => name === lowerLabel || name === optionName,
      (name) => lowerLabel.includes(name),
      (name) => !name.includes(" ") && words.some((word) => SpeciesLineage.withinOneEdit(word, name)),
    ];
    for (const test of tests) {
      const index = names.findIndex((name) => name !== "" && test(name));
      if (index !== -1) return index;
    }
    return -1;
  }

  /** True when the two strings differ by at most one inserted, deleted or substituted character. */
  static withinOneEdit(a: string, b: string): boolean {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    let j = 0;
    let edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) {
        i++;
        j++;
        continue;
      }
      if (++edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else {
        i++;
        j++;
      }
    }
    return edits + (a.length - i) + (b.length - j) <= 1;
  }

  /**
   * A lineage option's description. DDB's option text is the lineage's lore only, and the benefits
   * are a row of the trait's table, so the option gets the table cut down to its own row and the
   * trait's rules for casting those spells (every paragraph after the "choose a lineage" one), as the
   * official lineage documents show theirs. A trait without a table lists each option's benefits in
   * the option text itself (Gnomish Lineage); there only the trait's spellcasting ability sentence is
   * added when the option leaves it out.
   */
  static optionDescription({ traitDescription, optionDescription, label }: {
    traitDescription: string;
    optionDescription: string;
    label: string;
  }): string {
    const trait = document.createElement("div");
    trait.innerHTML = traitDescription ?? "";
    const table = trait.querySelector("table");
    const option = optionDescription ?? "";
    if (!table) {
      if ((/spellcasting ability/i).test(utils.stripHtml(option))) return option;
      const abilityRegex = /((?:Intelligence|Wisdom|Charisma)(?:, (?:Intelligence|Wisdom|Charisma))*,? or (?:Intelligence|Wisdom|Charisma) is your spellcasting ability[^.:;]*)/i;
      const sentence = utils.stripHtml(traitDescription ?? "").match(abilityRegex)?.[1];
      return sentence ? `${option}\n<p>${sentence.trim()}.</p>` : option;
    }
    const rows = Array.from(table.querySelectorAll("tbody tr"));
    const index = SpeciesLineage.rowIndex(rows.map((row) => row.querySelector("td")?.textContent ?? ""), label);
    if (index === -1) return option;
    rows.forEach((row, i) => {
      if (i !== index) row.remove();
    });
    const rules = Array.from(trait.children)
      .filter((element) => element.tagName === "P")
      .slice(1)
      .map((element) => element.outerHTML);
    return [option, table.outerHTML, ...rules].filter((part) => part.trim() !== "").join("\n");
  }

  /**
   * The lineage the character picked for a lineage choice trait (by name), as DDB records it, else
   * null.
   */
  static pickedOption(ddb: IDDBData, traitName: string): IDDBChoiceResult | null {
    const name = SpeciesLineage.#traitName(traitName);
    const trait = (ddb.character.race?.racialTraits ?? [])
      .find((racialTrait) => SpeciesLineage.#traitName(racialTrait.definition.name) === name);
    if (!trait) return null;
    return DDBDataUtils.getChoices({ ddb, type: "race", feat: trait.definition })
      .find((choice) => Boolean(choice.label)) ?? null;
  }

  /**
   * The `system.identifier` of the document that grants a lineage's spells, for spells DDB records
   * under a "... Spells" companion trait (`lookupName`): the picked lineage's document ("drow",
   * "fiendish-legacy-abyssal"), or the lineage trait itself when its options are only a spellcasting
   * ability and no lineage documents are built. Null for other spells, and for other species'
   * lineage traits.
   */
  static spellSourceIdentifier(ddb: IDDBData, lookupName: string | null | undefined, species: TLineageSpecies): string | null {
    const traitName = SpeciesLineage.spellsTraitParent(lookupName, species);
    if (!traitName) return null;
    const label = SpeciesLineage.pickedOption(ddb, traitName)?.label;
    const bareAbility = DICTIONARY.actor.abilities
      .some((ability) => ability.long === utils.nameString(label ?? "").toLowerCase().trim());
    return !label || bareAbility
      ? DDBDataUtils.featureIdentifier(traitName)
      : SpeciesLineage.optionIdentifier(traitName, label);
  }

  /**
   * A lineage option's `system.identifier`: its book name, behind the trait's prefix where the
   * official content adds one (Fiendish Legacy's Abyssal is `fiendish-legacy-abyssal`, Elven
   * Lineage's Drow is `drow`), without its parenthesised qualifier where the official leaves that
   * out (Giant Ancestry's "Fire's Burn (Fire Giant)" is `fires-burn`).
   */
  static optionIdentifier(traitName: string | null | undefined, label: string | null | undefined): string {
    const config = SpeciesLineage.#config(traitName);
    const name = SpeciesLineage.optionName(label, traitName);
    const bookName = config?.optionIdentifierDropsQualifier ? name.replace(/\s*\([^()]*\)\s*$/, "") : name;
    return DDBDataUtils.featureIdentifier(`${config?.optionIdentifierPrefix ?? ""}${bookName}`);
  }

}
