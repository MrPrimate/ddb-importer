import { DICTIONARY } from "../../../config/_module";
import logger from "../../../lib/Logger";
import utils from "../../../lib/Utils";
import DDBDataUtils from "../../lib/DDBDataUtils";
import type SpellListFactory from "../../spells/SpellListFactory";

export default class SpellListExtractor {

  USE_COLUMN_HEADER = false;

  USE_COLUMN_NUMBER = true;

  SPELL_COLUMN_NUMBER = 1;

  SPELL_COLUMN_HEADER = "Prepared Spells";

  RENAME_REGEX = / Spells$/;

  name: string;

  description: string;

  is2014: boolean;

  is2024: boolean;

  sourceId: number | null;

  /** The page identity for the list, a subclass list's subclass identifier (SpellListFactory). */
  identity: ISpellListPageIdentity = {};

  constructor({
    name,
    description,
    is2014 = false,
    is2024 = true,
    sourceId = null,
  }: {
    name: string;
    description: string;
    is2014?: boolean;
    is2024?: boolean;
    sourceId?: number | null;
  } = { name: "", description: "" }) {
    this.name = name;
    this.description = description;
    this.is2014 = is2014;
    this.is2024 = is2024;
    this.sourceId = sourceId;
  }

  extractSpells(withLevel?: false): string[];
  extractSpells(withLevel: true): Record<string, string[]>;
  extractSpells(withLevel = false): string[] | Record<string, string[]> {
    const levelRegex = /(\d+)/;
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = this.description;

    const table = tempDiv.querySelector("table");
    if (!table) {
      logger.error("No table found in the HTML", { this: this, description: this.description });
      return withLevel ? {} : [];
    }

    const headers = table.querySelectorAll("thead th");
    let spellColumnIndex = -1;

    headers.forEach((header, index) => {
      if (this.USE_COLUMN_NUMBER && index === this.SPELL_COLUMN_NUMBER) {
        spellColumnIndex = index;
      } else if (this.USE_COLUMN_HEADER && header.textContent.trim().includes(this.SPELL_COLUMN_HEADER)) {
        spellColumnIndex = index;
      }
    });

    if (headers.length === 0) {
      spellColumnIndex = 1;
    }

    if (spellColumnIndex === -1) {
      logger.error(`Unable to find spell column in table headers`, { this: this, headers });
      throw new Error(`Unable to parse spell column header`);
    }

    const rows = table.querySelectorAll("tbody tr");
    const spells: any = withLevel ? {} : [];
    const expansions = DICTIONARY.parsing.spellTableNameExpansions[utils.nameString(this.name)] ?? {};

    rows.forEach((row) => {
      const cells = row.querySelectorAll("td");
      if (cells.length > spellColumnIndex) {
        const spellsCell = cells[spellColumnIndex];
        const spellsText = spellsCell.textContent.trim();

        if (spellsText) {
          // asterisks are table footnote markers ("Identify*" = a Divination spell, "Hangover *" =
          // a new spell in this book), and textContent keeps non-breaking spaces as U+00A0
          // a qualifier can hold commas of its own ("Conjure Animals (bats, rats, or wolves only)"),
          // so only commas outside brackets separate spells
          const spellsInCell = spellsText.split(/,(?![^()]*\))/)
            .map((spell: string) => utils.nameString(spell.replace(/[*\u00a0]/g, " ").replace(/\s+/g, " ")))
            .filter((spell: string) => spell !== "")
            .map((spell: string) => expansions[spell] ?? spell);
          const level = `${cells[0].textContent.trim()}`.match(levelRegex);
          if (withLevel && level) {
            spells[level[0]] = spells[level[0]] ?? [];
            spells[level[0]].push(...spellsInCell);
          } else if (!withLevel) {
            spells.push(...spellsInCell);
          }
        }
      }
    });

    return spells;
  }

  async generateSpellList(type = "class"): Promise<void> {

    if (!game.user.isGM) return;

    // Features routed here without a table of their own are not missing data: Maverick Spells
    // picks from whole class lists, Circle of the Land Spells keeps its tables on the land
    // options, and Vestige Spells points at the chosen Cleric domain's existing list.
    if (!this.description.includes("<table")) {
      logger.debug(`No spell table in ${type} "${this.name}", no spell list generated`);
      return;
    }

    const spellListFactory = new (globalThis as any).DDBImporter.lib.SpellLists.SpellListFactory({ type }) as SpellListFactory;
    await spellListFactory.init();

    const spells = this.extractSpells();

    if (spells.length === 0) {
      logger.warn(`No spells found for ${type} "${this.name}"`, { this: this });
      return;
    }

    const name = this.name.replace(this.RENAME_REGEX, "");

    const sources = spellListFactory.sources ?? [];
    const source = sources.find((s) => s.id === this.sourceId) ?? sources.find((s) => s.id === 9999999);
    if (!source) {
      logger.warn(`No spell list source found for ${type} "${name}" (sourceId: ${this.sourceId})`, { this: this });
      return;
    }

    logger.debug(`Generating Spell List for ${type} "${name}" from source "${source.acronym}" with spells:`, { spells, this: this });

    spellListFactory.generateSpellUuidsForSourceAndSpellList(source.acronym, name, spells, [this.is2014 ? "is2014" : "is2024"]);

    await spellListFactory.buildSpellList(source, name, {
      ...this.identity,
      // the identifier subclass lists were given before they followed the subclass
      earlierIdentifiers: [...(this.identity.earlierIdentifiers ?? []), DDBDataUtils.classIdentifierName(name)],
    });
    await spellListFactory.registerSpellLists();
  }

}
