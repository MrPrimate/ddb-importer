import { DICTIONARY } from "../../config/_module";
import { CompendiumHelper, DDBSources, logger, utils } from "../../lib/_module";
import { DDBDataUtils } from "../lib/_module";


const BASE_CLASS_PAGE: I5eSpellsJournalPageData = {
  sort: 1,
  name: "Spell List",
  type: "spells",
  system: {
    type: "class",
    grouping: "level",
    description: {
      value: "",
    },
    spells: [],
    unlinkedSpells: [],
    identifier: "",
  },
  title: {
    show: true,
    level: 3,
  },
  image: {},
  text: {
    format: 1,
  },
  src: null,
  ownership: {
    default: -1,
  },
  flags: {
    ddbimporter: {},
    dnd5e: {
      tocHidden: true,
    },
  },
};


export default class SpellListFactory {

  journalCompendium: CompendiumCollection.Any | null = null;
  spellListJournalNameBit = "Spell List";
  spellListJournalFlagName = "DDB Spell List";
  sources: ISpellListSource[] | null = null;
  filteredSources: ISpellListSource[] = [];
  spellCompendium: CompendiumCollection.Any | null = null;
  journalFolder: ({ _id: string; name: string } & Folder) | null = null;
  uuidsBySourceAndSpellListName: Record<string, Record<string, string[]>> = {};
  available = false;
  type = "class";
  ALL_SPELL_LISTS: string[] = [];

  /** Basic Rules (2014) and Free Rules (2024) source ids mapped to their Player's Handbook. */
  static BASIC_RULES_FALLBACK: Record<number, number> = { 1: 2, 148: 145 };

  #buildSources() {
    const ddbSources = foundry.utils.getProperty(CONFIG, "DDB.sources") as IDDBConfigSource[] | undefined;
    if (!ddbSources) return;

    const sources = ddbSources
      .filter((s) => s.isReleased)
      .map((s) => {
        return {
          id: s.id,
          acronym: DDBSources.getAdjustedSourceBook(s.name),
          label: s.description,
        };
      });

    sources.push({
      id: 9999999,
      acronym: "Homebrew",
      label: "Homebrew",
    });

    this.sources = sources;
    this.filteredSources = sources.filter((s) =>
      utils.getSetting<boolean>("use-basic-rules")
      || !DICTIONARY.sourceCategories.basicRules.includes(s.id),
    );

  }

  constructor({ type = "class" } = {}) {
    this.type = type;
    this.journalCompendium = CompendiumHelper.getCompendiumType("journals") ?? null;
    this.spellCompendium = CompendiumHelper.getCompendiumType("spells") ?? null;
    this.#buildSources();

    for (const source of this.sources ?? []) {
      this.uuidsBySourceAndSpellListName[source.acronym] = {};
    }

    if (this.journalCompendium && this.spellCompendium) {
      this.available = true;
    } else {
      logger.error("Spell List Factory not available, check your compendiums exist.");
    }
  }

  async _getIndexes() {
    if (!this.spellCompendium || !this.journalCompendium) return;
    await this.spellCompendium.getIndex({
      fields: ["name", "flags.ddbimporter.originalName", "flags.ddbimporter.definitionId", "flags.ddbimporter.isLegacy", "flags.ddbimporter.is2014", "flags.ddbimporter.is2024"],
    });
    await this.journalCompendium.getIndex({
      fields: ["name", "flags.ddbimporter"],
    });

  }

  async init() {
    if (!this.available) return;
    if (!this.journalCompendium) return;

    await this._getIndexes();

    this.journalFolder = await CompendiumHelper.createFolder({
      pack: this.journalCompendium,
      name: `${this.spellListJournalNameBit}s`,
      flagTag: "spell-lists",
      entityType: "JournalEntry",
    });
  }

  async generateSpellUuidsForSourceAndSpellList(sourceAcronym: string, spellListName: string, spellNames: string[], trueFlags: string[] = ["is2024"]) {
    this._addSpellListOutline(spellListName, sourceAcronym);
    if (!this.spellCompendium) {
      logger.warn("Spell compendium not found, unable to generate spell list uuids");
      return;
    }

    const flagsMatch = (flags: string[]) => (s: Record<string, unknown>) =>
      flags.every((flag) => foundry.utils.getProperty(s, `flags.ddbimporter.${flag}`) === true);
    const names = (s: Record<string, unknown>) => [
      foundry.utils.getProperty(s, "name") as string,
      foundry.utils.getProperty(s, "flags.ddbimporter.originalName") as string | undefined,
    ].filter((n): n is string => Boolean(n)).map((n) => n.toLowerCase());
    // DDB keeps the wizard's name on its 2024 spells ("Tasha's Hideous Laughter") while some books
    // list them without it ("Hideous Laughter"), so an exact miss accepts a possessive prefix
    const possessive = /^[^\s'’]+['’]s (.+)$/;

    const index = this.spellCompendium.index;
    // Book tables also qualify a spell: "Glyph of Warding (Thunder)", "Conjure Elemental (Cold damage
    // only)", or tag DDB's reprint by the book's initials, "Absorb Elements FoE" for "Absorb Elements
    // (Frontiers of Eberron)". An exact miss retries without the qualifier, and a tag first tries the
    // reprint whose bracketed book name has those initials.
    const initials = (book: string) => book.split(/\s+/).map((word) => word[0]).join("");
    const findSpell = (spellName: string, matches: (s: Record<string, unknown>) => boolean) => {
      const exact = (wanted: string) => index.find((s) => matches(s) && names(s).includes(wanted))
        ?? index.find((s) => matches(s) && names(s).some((n) => possessive.exec(n)?.[1] === wanted));
      const wanted = spellName.toLowerCase();
      const found = exact(wanted);
      if (found) return found;
      const qualified = (/^(.+?)\s*\([^()]*\)$/).exec(spellName);
      if (qualified) return exact(qualified[1].toLowerCase());
      const tagged = (/^(.+?)\s+([A-Za-z]*[A-Z][A-Za-z]*[A-Z][A-Za-z]*)$/).exec(spellName);
      if (!tagged) return undefined;
      const base = tagged[1].toLowerCase();
      const reprint = new RegExp(`^${utils.escapeRegExp(base)} \\(([^()]+)\\)$`);
      return index.find((s) => matches(s) && names(s).some((n) => {
        const book = reprint.exec(n)?.[1];
        return book !== undefined && initials(book) === tagged[2].toLowerCase();
      })) ?? exact(base);
    };

    // A 2024 table can name a spell by its 2014 name ("Arcane Hand" for Bigby's Hand), or list a
    // spell that only has a 2014 printing (Healing Spirit); the list links that printing rather than
    // dropping the spell.
    const rulesetFlags = ["is2014", "is2024"];
    const anyRuleset = flagsMatch(trueFlags.filter((flag) => !rulesetFlags.includes(flag)));
    const findListSpell = (spellName: string) => {
      const inRuleset = findSpell(spellName, flagsMatch(trueFlags));
      if (inRuleset) return inRuleset;
      const renamed = trueFlags.includes("is2024") ? DICTIONARY.spell.renamed2024[spellName] : undefined;
      const renamedSpell = renamed ? findSpell(renamed, flagsMatch(trueFlags)) : undefined;
      if (renamedSpell) return renamedSpell;
      const otherRuleset = findSpell(spellName, anyRuleset);
      if (otherRuleset) {
        logger.debug(`Spell list ${spellListName} in source ${sourceAcronym} links "${spellName}" from another ruleset`);
      }
      return otherRuleset;
    };

    for (const spellName of spellNames) {
      const spell = findListSpell(spellName);
      if (!spell) {
        logger.warn(`Unable to find Spell "${spellName}" for spell list ${spellListName} in source ${sourceAcronym}`, {
          spellName,
          spellListName,
          sourceAcronym,
          trueFlags,
        });
        continue;
      }
      this.uuidsBySourceAndSpellListName[sourceAcronym][spellListName].push(spell.uuid);
    }
  }

  _addSpellListOutline(spellListName: string, sourceAcronym: string) {
    this.uuidsBySourceAndSpellListName[sourceAcronym][spellListName] = [];
  }

  /**
   * The fixed id a source's spell list journal is created under.
   * @param {ISpellListSource} source the source book
   * @returns {string} the journal id
   */
  _spellListJournalId(source: ISpellListSource): string {
    return utils.namedIDStub(source.label, { prefix: source.acronym.replaceAll(" ", "").replaceAll(".", "") });
  }

  async _createSpellListJournal(source: ISpellListSource) {
    if (!this.journalCompendium) {
      logger.error("Journal compendium not found, unable to create spell list journal");
      return undefined;
    }
    const journalData = {
      _id: this._spellListJournalId(source),
      name: source.label,
      sort: source.id,
      ownership: {
        default: CONST.DOCUMENT_OWNERSHIP_LEVELS.OBSERVER,
      },
      flags: {
        ddbimporter: {
          type: this.spellListJournalFlagName,
          sourceId: source.id,
          sourceCode: source.acronym,
          sourceName: source.label,
        },
      },
      folder: this.journalFolder?._id,
    };
    logger.debug(`Creating Spell Journal: ${source.label}`, { journalData, source });
    const journal = await JournalEntry.create(
      journalData as unknown as JournalEntry.CreateInput,
      {
        pack: this.journalCompendium.metadata.id,
        displaySheet: false,
        keepId: true,
      } as Parameters<typeof JournalEntry.create>[1],
    );
    return journal as JournalEntry.Implementation | undefined;
  }

  async _getSpellListJournal(source: ISpellListSource): Promise<JournalEntry.Implementation | undefined> {
    if (!this.journalCompendium) {
      logger.error("Journal compendium not found, unable to get spell list journal");
      return undefined;
    }
    const journalHit = this.journalCompendium.index.find((j) =>
      foundry.utils.getProperty(j, "flags.ddbimporter.type") === this.spellListJournalFlagName
      && foundry.utils.getProperty(j, "flags.ddbimporter.sourceCode") === source.acronym,
    )
      // the index can lose the flags when another module re-indexes the pack, and Foundry 14.371+
      // rejects creating the journal again under its fixed id
      ?? this.journalCompendium.index.get(this._spellListJournalId(source));
    if (journalHit) {
      return await this.journalCompendium.getDocument(journalHit._id) as JournalEntry.Implementation;
    }
    logger.debug(`Creating Spell List Journal for ${source.acronym}`);
    const journal = await this._createSpellListJournal(source);
    return journal;
  }

  /**
   * The spell list page for `spellListName` in a source's journal, created if missing. A class list
   * is identified by the class's name; a subclass list passes `identifier`, the subclass's own
   * identifier, since dnd5e only uses a subclass list for an actor with a subclass of that
   * identifier. A page built under one of `earlierIdentifiers` (the short pre-6.1 form, or the
   * feature-name form subclass lists were once given) takes the new identifier rather than being
   * duplicated, unless it is one of `otherIdentifiers`, another printing's own page.
   */
  async _getJournalSpellListPage(
    journal: JournalEntry.Implementation,
    spellListName: string,
    source: ISpellListSource,
    { identifier, earlierIdentifiers = [], otherIdentifiers = [] }: ISpellListPageIdentity = {},
  ) {
    const spellListIdentifier = identifier ?? DDBDataUtils.classIdentifierName(spellListName);
    const findPage = () => journal.pages?.find((p) => foundry.utils.getProperty(p, "system.identifier") === spellListIdentifier
      && foundry.utils.getProperty(p, "system.type") === this.type);
    const page = findPage();
    if (page) return page;

    const earlier = new Set(earlierIdentifiers.filter((id) => id !== spellListIdentifier && !otherIdentifiers.includes(id)));
    const earlierPage = earlier.size
      ? journal.pages?.find((p) => p.type === "spells"
        && foundry.utils.getProperty(p, "system.type") === this.type
        && earlier.has(foundry.utils.getProperty(p, "system.identifier") as string))
      : undefined;
    if (earlierPage) {
      logger.debug(`Renaming Spell List Page ${earlierPage.name} identifier to ${spellListIdentifier}`);
      await journal.updateEmbeddedDocuments("JournalEntryPage", [
        { _id: earlierPage._id, system: { identifier: spellListIdentifier } },
      ] as unknown as Parameters<typeof journal.updateEmbeddedDocuments>[1]);
      return findPage() ?? earlierPage;
    }

    const prefix = source.acronym.replaceAll(" ", "").replaceAll(".", "");
    const nameId = utils.namedIDStub(spellListName, { prefix });
    const pageData = foundry.utils.deepClone(BASE_CLASS_PAGE) as typeof BASE_CLASS_PAGE & { _id?: string };
    pageData.system.type = this.type;
    pageData.system.identifier = spellListIdentifier;
    pageData.name = `${spellListName} ${this.spellListJournalNameBit}`;
    // two subclasses whose features share a name ("Expanded Spell List") need a page each, and the
    // identifier's stub is truncated, so it can be taken too
    const identifierId = utils.namedIDStub(spellListIdentifier, { prefix });
    pageData._id = !journal.pages?.has(nameId)
      ? nameId
      : !journal.pages?.has(identifierId) ? identifierId : foundry.utils.randomID();
    logger.debug(`Creating Spell Journal Page ${pageData.name}`);
    await journal.createEmbeddedDocuments("JournalEntryPage", [pageData as unknown as JournalEntryPage.CreateInput], { keepId: true });
    return findPage();
  }

  async _generateJournalSpellListPage(
    journal: JournalEntry.Implementation | undefined,
    spellListName: string | null = null,
    source: ISpellListSource | null = null,
    identity: ISpellListPageIdentity = {},
  ) {
    // both the spell list name and source are required to generate a page
    if (!spellListName || !source) return;
    if (!journal) {
      logger.error(`Journal not found for ${source.label}`);
      return;
    }

    if (this.uuidsBySourceAndSpellListName[source.acronym][spellListName].length === 0) return;
    const spells = this.uuidsBySourceAndSpellListName[source.acronym][spellListName];

    if (spells.length === 0) return;
    const page = await this._getJournalSpellListPage(journal, spellListName, source, identity);
    if (!page) {
      logger.error(`Spell list page ${spellListName} could not be created for ${source.acronym}`);
      return;
    }
    const newSpells = new Set([...(page.system.spells ?? []), ...spells]);
    const update = {
      _id: page._id,
      system: {
        spells: Array.from(newSpells),
      },
    };

    logger.debug(`Updating Journal Page`, { update, page, spells, newSpells });
    await journal.updateEmbeddedDocuments("JournalEntryPage", [update] as unknown as Parameters<typeof journal.updateEmbeddedDocuments>[1]);

  }

  _sourceHasSpells(source: ISpellListSource, spellListName: string) {
    const spellNumber = this.uuidsBySourceAndSpellListName[source.acronym][spellListName].length;
    if (spellNumber > 0) return true;
    logger.verbose(`Found ${spellNumber} Spells found for source "${source.label}" and class "${spellListName}"`);
    return false;
  }

  async buildSpellList(source: ISpellListSource, spellListName: string, identity: ISpellListPageIdentity = {}) {
    if (!this.available) return;
    if (!this.sources) return;
    if (!this._sourceHasSpells(source, spellListName)) {
      logger.verbose(`No Spells found for source "${source.label}"`);
      return;
    }
    const journal = await this._getSpellListJournal(source);
    await this._generateJournalSpellListPage(journal, spellListName, source, identity);
  }

  /**
   * Adds compendium spells, matched by DDB definition id, to a named list, one page per source
   * book. Existing pages are extended rather than replaced, so this can top up a list the spell
   * munch built (DDB's class spell endpoint stops at the class's highest slot level, which
   * leaves the Warlock list without its Mystic Arcanum levels).
   * @returns definition ids resolved to compendium uuids, after writing and registering the lists
   */
  async addSpellsByDefinitionId(spellListName: string, spells: { id: number; sourceId?: number | null }[]): Promise<number[]> {
    if (!this.available || !this.sources || !this.spellCompendium) return [];
    await this.init();

    const homebrew = this.sources.find((s) => s.id === 9999999);
    const touchedSources = new Set<ISpellListSource>();
    const resolved = new Set<number>();

    for (const spell of spells) {
      // basic rules books get no journal unless the setting asks for them, their spells sit on
      // the matching Player's Handbook page instead
      const sourceId = spell.sourceId && !this.filteredSources.some((s) => s.id === spell.sourceId)
        ? SpellListFactory.BASIC_RULES_FALLBACK[spell.sourceId] ?? spell.sourceId
        : spell.sourceId;
      const source = this.filteredSources.find((s) => s.id === sourceId) ?? homebrew;
      if (!source) continue;
      const match = this.spellCompendium.index.find((s) =>
        foundry.utils.getProperty(s, "flags.ddbimporter.definitionId") === spell.id,
      );
      if (!match) {
        logger.debug(`Spell definition ${spell.id} not found in spell compendium for spell list ${spellListName}`);
        continue;
      }
      if (!touchedSources.has(source)) {
        this._addSpellListOutline(spellListName, source.acronym);
        touchedSources.add(source);
      }
      this.uuidsBySourceAndSpellListName[source.acronym][spellListName].push(match.uuid);
      resolved.add(spell.id);
    }

    if (resolved.size === 0) return [];

    for (const source of touchedSources) {
      await this.buildSpellList(source, spellListName);
    }
    await this.registerSpellLists();
    return [...resolved];
  }

  async registerSpellLists() {
    if (!this.available) return;
    await this.init();
    if (!this.journalCompendium) return;

    const spellListJournals = this.journalCompendium.index.filter((j) =>
      foundry.utils.getProperty(j, "flags.ddbimporter.type") === this.spellListJournalFlagName,
    );

    const pages = [];

    for (const journal of spellListJournals) {
      const journalEntry = await this.journalCompendium.getDocument(journal._id) as JournalEntry.Implementation;
      const spellListPages = journalEntry.pages?.filter((p) => p.type === "spells") ?? [];
      pages.push(...spellListPages.map((p) => p.uuid));
    }

    for (const page of pages) {
      dnd5e.registry.spellLists.register(page);
    }
  }

}
