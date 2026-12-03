import { DICTIONARY, SETTINGS } from "../config/_module";
import logger from "./Logger";
import utils from "./Utils";

type TDDBSourceTypes = IDDBBaseSourcesDefinition | IDDBSourceIdAndPageDefinition | IDDBSourcesDefinition | IDDBSourceIdsDefinition;

export interface IDDBSourceResponse extends I5eSourceInfo {
  id?: number;
  categoryId?: number;
}

export default class DDBSources {

  static getSource(bookCode: string): IDDBConfigSource | null {
    const source = (CONFIG.DDB?.sources ?? []).find(
      (s: any) => typeof s?.name === "string" && s.name.toLowerCase() === bookCode.toLowerCase(),
    );
    return source ?? null;
  }

  /**
   * Given a book code e.g. DMG returns full name e.g. Dungeon Master's Guide. Returns empty string if not found.
   */
  static getBookName(bookCode: string): string {
    const book = DDBSources.getSource(bookCode);
    if (book) {
      return book.description;
    } else {
      return "";
    }
  }

  /**
   * Given a book code e.g. DMG returns the book's DDB source ID. Returns null if not found.
   * @param bookCode
   * @returns
   */
  static getBookId(bookCode: string): number | null {
    const src = DDBSources.getSource(bookCode);
    const id = src ? Number(src.id) : Number.NaN;
    return Number.isFinite(id) ? id : null;
  }

  static is2014Source(source: IDDBSource) {
    const force2024 = DICTIONARY.source.is2024.includes(source.sourceId);
    if (force2024) return false;
    // if game is set to modern rules force items that have a 2024 source to be 2024
    if (utils.getSetting<string>("rulesVersion", "dnd5e") === "modern") {
      if (force2024) return false;
    }
    const force2014 = DICTIONARY.source.is2014.includes(source.sourceId);
    if (force2014) return true;
    if (force2024) return false;
    return Number.isInteger(source.sourceId) && source.sourceId < 145;
  }

  /**
   * The rules version of an unsourced homebrew definition. DDB gives homebrew no sources, so unless it is
   * flagged legacy it has no ruleset of its own and follows the dnd5e system rules setting. Callers use
   * this ahead of their source check: `homebrewIs2014(definition) ?? <source check>`.
   * @param {object | null} [definition] the DDB definition (or catalog entry)
   * @param {IDDBSource[] | null} [definition.sources] its sources
   * @param {boolean} [definition.isHomebrew] whether DDB marks it as homebrew
   * @param {boolean} [definition.isLegacy] DDB's legacy (2014 printing) flag
   * @returns {boolean | null} true for 2014, false for 2024, null when it is not unsourced homebrew
   */
  static homebrewIs2014(
    definition: { sources?: IDDBSource[] | null; isHomebrew?: boolean | null; isLegacy?: boolean | null } | null | undefined,
  ): boolean | null {
    if (!definition?.isHomebrew || (definition.sources?.length ?? 0) > 0) return null;
    if (definition.isLegacy) return true;
    return utils.getSetting<string>("rulesVersion", "dnd5e") === "legacy";
  }

  /**
   * Whether a DDB class definition plays by the 2014 rules: unsourced homebrew by homebrewIs2014,
   * anything else when every one of its sources is a 2014 book. A subclass plays by its class's
   * rules, so pass the parent class's definition for one.
   */
  static definitionIs2014(
    definition: { sources?: IDDBSource[] | null; isHomebrew?: boolean | null; isLegacy?: boolean | null },
  ): boolean {
    return DDBSources.homebrewIs2014(definition)
      ?? (definition.sources ?? []).every((source) => DDBSources.is2014Source(source));
  }

  static is2024Source(source: IDDBSource) {
    const force2014 = DICTIONARY.source.is2014.includes(source.sourceId);
    if (force2014) return false;
    // if game is set to modern rules force items that have a 2024 source to be 2024
    if (utils.getSetting<string>("rulesVersion", "dnd5e") === "modern") {
      if (force2014) return false;
    }
    const force2024 = DICTIONARY.source.is2024.includes(source.sourceId);
    if (force2024) return true;
    return Number.isInteger(source.sourceId) && source.sourceId >= 145;
  }

  /**
   * The rules version the spell, item and monster munches are limited to, from the shared muncher
   * selector. "Use system rules" follows the dnd5e rulesVersion setting.
   * @returns {T5eRulesVersion | null} the only rules version to keep, or null to keep both
   */
  static getMunchRulesFilter(): T5eRulesVersion | null {
    const choice = utils.getSetting<string>("munching-policy-content-rules-version") ?? "SYSTEM";
    if (choice === "2014" || choice === "2024") return choice;
    if (choice === "BOTH") return null;
    return utils.getSetting<string>("rulesVersion", "dnd5e") === "modern" ? "2024" : "2014";
  }

  /**
   * The rules version the class, species, feat and background munches import, from the shared
   * character muncher selector. "Use system rules" (stored as SYSTEM, or "" by older worlds)
   * follows the dnd5e rulesVersion setting.
   * @returns {T5eRulesVersion} the rules version to import
   */
  static getCharacterRulesVersion(): T5eRulesVersion {
    const choice = utils.getSetting<string>("munching-policy-character-class-rules-version") ?? "SYSTEM";
    if (choice === "2014" || choice === "2024") return choice;
    return utils.getSetting<string>("rulesVersion", "dnd5e") === "modern" ? "2024" : "2014";
  }

  /**
   * Does a sourced definition pass the munch rules filter? Unsourced homebrew always passes: it has
   * no ruleset of its own (the parsers give it the system's), so the homebrew toggles govern it.
   * @param {object} definition the DDB definition, after the category stage trimmed its sources
   * @param {T5eRulesVersion | null} rules the rules version to keep, null keeps everything
   * @param {object} [options]
   * @param {boolean} [options.anySource2014=false] count it as 2014 when any source is 2014, rather
   *   than only when every source is (items flagged legacy, matching DDBItem)
   * @returns {boolean} whether to keep it
   */
  static definitionMatchesRules(
    definition: { sources?: IDDBSource[] | null },
    rules: T5eRulesVersion | null,
    { anySource2014 = false }: { anySource2014?: boolean } = {},
  ): boolean {
    if (rules === null) return true;
    const sources = definition.sources ?? [];
    if (sources.length === 0) return true;
    const is2014 = anySource2014
      ? sources.some((source) => DDBSources.is2014Source(source))
      : sources.every((source) => DDBSources.is2014Source(source));
    return rules === "2014" ? is2014 : !is2014;
  }

  /**
   * The rules version to show after a book's name when it differs from the dnd5e system rules, so
   * books in mixed categories (Kobold Press, Critical Role) show which ruleset they belong to.
   * @param {number} sourceId the DDB source id
   * @returns {string | null} "2014" on a modern system for 2014 books, "2024" on a legacy system for
   *   2024 books, otherwise null
   */
  static getBookRulesLabel(sourceId: number): T5eRulesVersion | null {
    const source: IDDBSource = { sourceId, pageNumber: null, sourceType: 1 };
    const systemIsModern = utils.getSetting<string>("rulesVersion", "dnd5e") === "modern";
    if (systemIsModern) return DDBSources.is2014Source(source) ? "2014" : null;
    return DDBSources.is2024Source(source) ? "2024" : null;
  }

  /**
   * Is a book's content kept by an import limited to one rules version? The source preview on the
   * munch buttons leaves out books that fail it. A book is judged as a definition sourced only from it.
   * @param {number} sourceId the DDB source book id
   * @param {T5eRulesVersion | null} rules the rules version to keep, null keeps every book
   * @returns {boolean} whether the book is kept
   */
  static bookMatchesMunchRules(sourceId: number, rules: T5eRulesVersion | null): boolean {
    return DDBSources.definitionMatchesRules({ sources: [{ sourceId, pageNumber: null, sourceType: 1 }] }, rules);
  }

  /**
   * A book's display name with its rules label appended, see getBookRulesLabel. Some DDB titles
   * already carry the year (e.g. "Monster Manual (2014)"), and those are left as they are.
   */
  static getBookDisplayName(book: Pick<IDDBConfigSource, "id" | "name" | "description">): string {
    const name = book.description || book.name;
    const label = DDBSources.getBookRulesLabel(book.id);
    if (!label || name.includes(`(${label})`)) return name;
    return `${name} (${label})`;
  }

  static getAdjustedSourceBook(sourceBook: string) {
    const useBasicRules = utils.getSetting<boolean>("use-basic-rules");
    if (!useBasicRules && ["free-rules", "br-2024", "BR-2024"].includes(sourceBook)) {
      return "PHB 2024";
    } else if (!useBasicRules && sourceBook === "BR") {
      return "SRD 5.1";
    } else {
      return sourceBook.replace("-", " ");
    }
  }

  static getDDBSourceBook(sourceBook: string) {
    if (["SRD 5.1"].includes(sourceBook)) {
      return "BR";
    } else {
      return sourceBook.replace(" ", "-");
    }
  }

  static tweakSourceData(source: IDDBSourceResponse) {
    if (source.book === undefined) return;
    source.book = DDBSources.getAdjustedSourceBook(source.book);
    if (source.book === "BR") {
      source.license = "CC-BY-4.0";
    } else if (source.book === "br-2024") {
      source.book = "BR-2024";
    }
    if (utils.getSetting<boolean>("no-source-book-pages")) {
      source.page = "";
    }
  }

  /**
   * Given a definition, returns an array of sourcebook objects.
   * The sourcebook object is an object with the following properties:
   * - book: the name of the sourcebook
   * - page: the page number of the sourcebook
   * - license: the license of the sourcebook
   * - custom: the custom name of the sourcebook
   * - id: the id of the sourcebook
   * If the definition has a sources array, it will return an array of sourcebook objects.
   * If the definition has a sourceId, it will return an array with one sourcebook object.
   * If the definition has a sourceIds array, it will return an array with one sourcebook object for each sourceId.
   * If the definition has no source information, it will return an empty array.
   * @param {TDDBSourceTypes} definition item definition
   * @returns {Array} an array of sourcebook objects
   */

  static getSourceData(definition: TDDBSourceTypes): IDDBSourceResponse[] {
    const results = [];
    if ("sources" in definition && definition.sources && definition.sources.length > 0) {
      const definitionSources = definition.sources;
      const typeOneSources = definitionSources.filter((source) => source.sourceType === 1);
      const typeTwoSources = definitionSources.filter((source) => source.sourceType === 2);
      // is basic rules (e.g. SRD)
      const basicRules2014 = typeTwoSources.filter((source) => source.sourceId === 1);
      // should be type 2 but aren't for core weapons
      const basicRules2024 = definitionSources.filter((source) => source.sourceId === 148);
      const coreRules = definitionSources.filter((source) => source.sourceId === 198);
      const hasPage = definitionSources.some((source) => source.pageNumber !== null);
      const usePages = utils.getSetting<boolean>("no-source-book-pages") === false;
      const useBasicRules = utils.getSetting<boolean>("use-basic-rules");

      let sources = definitionSources;
      if (usePages && hasPage) {
        sources = definitionSources.filter((source) => source.pageNumber !== null);
      }

      // if just SRD on a source, lets add the PHB as well to avoid some _issues_
      if (sources.length === 1 && sources.find((s) => s.sourceType === 1 && s.sourceId === 1)) {
        sources.push({ sourceId: 2, sourceType: 1, pageNumber: null });
      }

      if (useBasicRules && coreRules.length > 0) {
        sources = coreRules;
      } else if (useBasicRules
        && utils.getSetting<string>("rulesVersion", "dnd5e") === "modern" && basicRules2024.length > 0
      ) {
        sources = basicRules2024;
      } else if (useBasicRules && basicRules2014.length > 0) {
        sources = basicRules2014;
      } else if (typeOneSources.length > 0) {
        sources = typeOneSources;
      }

      for (const ds of sources) {
        const ddbSource = CONFIG.DDB.sources.find((ddb) => ddb.id === ds.sourceId);

        const source: IDDBSourceResponse = {
          book: ddbSource ? ddbSource.name : "Homebrew",
          page: String(ds.pageNumber ?? ""),
          license: "",
          custom: "",
          id: ddbSource ? ddbSource.id : 9999999,
          categoryId: ddbSource ? ddbSource.sourceCategoryId : 9999999,
          rules: null,
        };
        DDBSources.tweakSourceData(source);
        results.push(source);
      }
    } else if ("sourceIds" in definition && definition.sourceIds) {
      for (const sourceId of definition.sourceIds) {
        const ddbSource = CONFIG.DDB.sources.find((ddb) => ddb.id === sourceId);
        const page = "sourcePageNumber" in definition && definition.sourcePageNumber ? String(definition.sourcePageNumber) : "";
        const source: IDDBSourceResponse = {
          book: ddbSource ? ddbSource.name : "Homebrew",
          page,
          license: "",
          custom: "",
          id: ddbSource ? ddbSource.id : 9999999,
          categoryId: ddbSource ? ddbSource.sourceCategoryId : 9999999,
          rules: null,
        };

        DDBSources.tweakSourceData(source);
        results.push(source);
      }
    } else if ("sourceId" in definition && definition.sourceId) {
      const ddbSource = CONFIG.DDB.sources.find((ddb) => ddb.id === definition.sourceId);
      const source: IDDBSourceResponse = {
        book: ddbSource ? ddbSource.name : "Homebrew",
        page: definition.sourcePageNumber ?? "",
        license: "",
        custom: "",
        id: ddbSource ? ddbSource.id : 9999999,
        categoryId: ddbSource ? ddbSource.sourceCategoryId : 9999999,
        rules: null,
      };
      DDBSources.tweakSourceData(source);
      results.push(source);
    } else if ("isHomebrew" in definition && definition.isHomebrew) {
      const source: IDDBSourceResponse = {
        book: "Homebrew",
        page: "",
        license: "",
        custom: "",
        id: 9999999,
        categoryId: 9999999,
        rules: null,
      };
      results.push(source);
    }
    return results;
  }

  /**
   * Parses the source data of a definition into a single source object
   * @param {TDDBSourceTypes} definition definition to parse
   * @returns {obj} a source object with the following properties: name, page, license, and custom
   */
  static parseSource(definition: TDDBSourceTypes): IDDBSourceResponse {
    const sources = DDBSources.getSourceData(definition);
    const latestSource = sources.length > 0
      ? sources.reduce((prev, current) => {
        return (prev.id ?? 0) > (current.id ?? 0) ? prev : current;
      })
      : null;

    if (!latestSource) {
      return {
        book: "Homebrew",
        page: "",
        license: "",
        custom: "",
        rules: null,
      };
    }
    delete latestSource.id;
    return latestSource;
  }

  static addSourcesHook() {
    if (!utils.getSetting<boolean>("register-source-books")) return;

    const ddbRaw: IDDBConfigSource[] = foundry.utils.getProperty(CONFIG, "DDB.sources") as IDDBConfigSource[];
    if (!ddbRaw) return;

    const sources: Record<string, string> = {};
    const validSources = ddbRaw.filter((s) => s.isReleased
      && (utils.getSetting<boolean>("use-basic-rules")
        || !DICTIONARY.sourceCategories.basicRules.includes(s.id)),
    ).map((s) => {
      if (s.name === "br-2024") s.name = "BR-2024";
      return s;
    });
    for (const source of validSources) {
      sources[source.name.replace("-", " ")] = source.description;
    }
    sources["Homebrew"] = "Homebrew";
    Object.assign(CONFIG.DND5E.sourceBooks, sources);
    CONFIG.DDB.sources.push({
      "id": 9999999,
      "name": "Homebrew",
      "description": "Homebrew",
      "sourceCategoryId": 9999999,
      "isReleased": true,
      "avatarURL": "",
      "sourceURL": "my-collection",
    });
    CONFIG.DDB.sourceCategories.push({
      id: 9999999,
      name: "Homebrew",
      description: "Homebrew",
    });
  }

  /**
   * The RAW book selection from the deprecated per-book filter, whether or not the filter is
   * enabled and whether or not the books sit in an included category. Deliberately unfiltered:
   * the UI lists it so a stale selection can be seen and removed. Import paths must use
   * getBookFilter().effective instead.
   */
  static getSelectedSourceIds(): number[] {
    return utils.getSetting<number[]>("munching-policy-muncher-sources")
      .map((id) => parseInt(`${id}`));
  }

  /**
   * The per-book filter as it applies to an import. The category filter runs first and strips
   * every source outside the included categories, so a selected book outside them can never
   * match; it is reported as ignored rather than applied. When NO selected book survives the
   * intersection the filter is treated as absent (effective = []), otherwise the whole import
   * would silently come back empty.
   */
  static getBookFilter(): { enabled: boolean; selected: number[]; effective: number[]; ignored: number[] } {
    const enabled = utils.getSetting<boolean>("munching-policy-use-source-filter");
    const selected = DDBSources.getSelectedSourceIds();
    if (!enabled) return { enabled, selected, effective: [], ignored: [] };
    const allowed = new Set(DDBSources.getAllowedSourceIds());
    const effective = selected.filter((id) => allowed.has(id));
    const ignored = selected.filter((id) => !allowed.has(id));
    return { enabled, selected, effective, ignored };
  }

  static getExcludedCategoryIds(): number[] {
    const includedCategoryIds = DDBSources.getIncludedCategoryIds();
    return CONFIG.DDB.sourceCategories.map((category) => category.id)
      .filter((id) => !includedCategoryIds.includes(id));
  }

  static getIncludedCategoryIds(): number[] {
    return utils.getSetting<number[]>("munching-policy-muncher-included-source-categories")
      .map((id) => parseInt(`${id}`));
  }


  static getSelectedMonsterTypeIds(): number[] {
    const chosenMonsterTypeIds = utils.getSetting<number[]>("munching-policy-muncher-monster-types")
      .map((id) => parseInt(`${id}`));
    return chosenMonsterTypeIds;
  }

  static AlwaysExcludedCategoryIds = DICTIONARY.sourceCategories.excluded;
  static AlwaysHiddenCategoryIds = DICTIONARY.sourceCategories.hidden;

  static getAllExcludedCategoryIds(): number[] {
    return Array.from(new Set([
      ...DDBSources.AlwaysHiddenCategoryIds,
      ...DDBSources.AlwaysExcludedCategoryIds,
      ...DDBSources.getExcludedCategoryIds(),
    ]));
  }

  static getCategoriesWithBooks(): IDDBConfigSourceCategory[] {
    const sourceCategories = new Set(CONFIG.DDB.sources.map((s) => s.sourceCategoryId));
    return CONFIG.DDB.sourceCategories
      .filter((cat) => sourceCategories.has(cat.id));
  }

  static getAvailableCategories(): IDDBConfigSourceCategory[] {
    const cats = DDBSources.getCategoriesWithBooks()
      .filter((cat) => !DDBSources.AlwaysExcludedCategoryIds.includes(cat.id));
    return cats;
  }

  static getAvailableCategoryIds(): number[] {
    return DDBSources.getAvailableCategories()
      .map((source) => source.id);
  }

  static getDisplaySourceCategories(includeHomebrew = false): IDDBConfigSourceCategory[] {
    return DDBSources.getAvailableCategories()
      .filter((c) => !DDBSources.AlwaysHiddenCategoryIds.includes(c.id)
      || (includeHomebrew && c.id === 9999999));
  }

  static getAllowedSources(): IDDBConfigSource[] {
    const excludedIds = DDBSources.getAllExcludedCategoryIds();
    const availableSources = CONFIG.DDB.sources
      .filter((source) => source.isReleased
        && !excludedIds.includes(source.sourceCategoryId),
      );
    return availableSources;
  }

  static getAllowedSourceIds(): number[] {
    return DDBSources.getAllowedSources()
      .map((source) => source.id);
  }

  static getAllowedSourceCategoryIds(): number[] {
    const sourceSet = new Set(DDBSources.getAllowedSources()
      .map((source) => source.sourceCategoryId));
    return Array.from(sourceSet);
  }

  // sources to use in ui
  static getDisplaySources(): IDDBConfigSource[] {
    const excludedIds = [...DDBSources.AlwaysExcludedCategoryIds, ...DDBSources.AlwaysHiddenCategoryIds];
    const availableSources = CONFIG.DDB.sources
      .filter((source) => source.isReleased && !excludedIds.includes(source.sourceCategoryId));
    return availableSources;
  }

  static isSourceInAllowedCategory(source: IDDBSource): boolean {
    const sourceCategory = CONFIG.DDB.sources.find((s) => s.id == source.sourceId);
    if (!sourceCategory) return false;
    return !DDBSources.getAllExcludedCategoryIds().includes(sourceCategory.sourceCategoryId);
  }

  static async updateSelectedSources(ids: (number | string)[]) {
    await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-muncher-sources", ids.map((id) => parseInt(`${id}`)));
  }

  static async updateIncludedCategories(ids: (number | string)[]) {
    await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-muncher-included-source-categories", ids.map((id) => parseInt(`${id}`)));
  }

  static CATEGORY_PRESET_LABELS: Record<TSourceCategoryPresetId, string> = {
    all: "All",
    none: "None",
    firstParty: "All 1st party (WotC)",
    firstPartyNoLegacy: "All 1st party (WotC), no legacy",
    rules2014: "5e (2014) 1st party",
    rules2024: "5.5e (2024) 1st party",
    partnered: "All partnered content",
    notLegacy: "Everything not legacy (5.5e compatible)",
  };

  /**
   * The categories in a shortcut group, resolved against the categories the UI offers. DDB has no
   * first party/partner flag on a category, so that split comes from the dictionary and any new
   * category DDB adds counts as partnered until it is listed there.
   */
  static getCategoryPresetIds(presetId: TSourceCategoryPresetId): number[] {
    const { firstParty, legacy, rules2024 } = DICTIONARY.sourceCategories;
    const filters: Record<TSourceCategoryPresetId, (id: number) => boolean> = {
      all: () => true,
      none: () => false,
      firstParty: (id) => firstParty.includes(id),
      firstPartyNoLegacy: (id) => firstParty.includes(id) && !legacy.includes(id),
      rules2014: (id) => firstParty.includes(id) && !rules2024.includes(id),
      rules2024: (id) => rules2024.includes(id),
      partnered: (id) => !firstParty.includes(id),
      notLegacy: (id) => !legacy.includes(id),
    };
    const filter = filters[presetId];
    if (!filter) return [];
    return DDBSources.getDisplaySourceCategories()
      .map((category) => category.id)
      .filter((id) => filter(id));
  }

  /** Every shortcut group with its categories, for the UI. */
  static getCategoryPresets(): ISourceCategoryPreset[] {
    const categories = DDBSources.getDisplaySourceCategories();
    return (Object.keys(DDBSources.CATEGORY_PRESET_LABELS) as TSourceCategoryPresetId[]).map((id) => {
      const categoryIds = DDBSources.getCategoryPresetIds(id);
      return {
        id,
        label: DDBSources.CATEGORY_PRESET_LABELS[id],
        categoryIds,
        categoryNames: categories
          .filter((category) => categoryIds.includes(category.id))
          // DDB sends entity-encoded names ("D&amp;D Beyond Drops")
          .map((category) => utils.htmlToDoc(category.name).body.textContent ?? category.name)
          .sort((a, b) => a.localeCompare(b))
          .join(", "),
      };
    });
  }

  /**
   * The included category ids after applying a preset to the current selection. Categories the UI
   * does not offer (hidden ones) are never touched, so "replace" keeps any that were set.
   */
  static resolveCategoryPreset(
    presetId: TSourceCategoryPresetId,
    mode: TSourceCategoryPresetMode,
    currentIds: number[] = DDBSources.getIncludedCategoryIds(),
  ): number[] {
    const categoryIds = DDBSources.getCategoryPresetIds(presetId);
    const presetIds = new Set(categoryIds);
    switch (mode) {
      case "add":
        return Array.from(new Set([...currentIds, ...categoryIds]));
      case "remove":
        return currentIds.filter((id) => !presetIds.has(id));
      case "replace":
      default: {
        const displayIds = new Set(DDBSources.getDisplaySourceCategories().map((category) => category.id));
        return Array.from(new Set([
          ...currentIds.filter((id) => !displayIds.has(id)),
          ...categoryIds,
        ]));
      }
    }
  }

  static async applyCategoryPreset(presetId: TSourceCategoryPresetId, mode: TSourceCategoryPresetMode) {
    await DDBSources.updateIncludedCategories(DDBSources.resolveCategoryPreset(presetId, mode));
  }

  static async updateSelectedMonsterTypes(ids: (number | string)[]) {
    await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-muncher-monster-types", ids.map((id) => parseInt(`${id}`)));
  }

  static async updateAllowedWeaponPropertySources() {
    const allowedSourceIds = new Set(utils.getSetting<number[]>("allowed-weapon-property-sources")
      .map((id) => parseInt(`${id}`)));

    const selectedAllowedSourceIds = utils.getSetting<number[]>("munching-policy-muncher-sources")
      .map((id) => parseInt(`${id}`));
    selectedAllowedSourceIds.forEach((id) => allowedSourceIds.add(id));

    const sourcesNotExcluded = CONFIG.DDB.sources
      .filter((s) => !DDBSources.getAllExcludedCategoryIds().includes(s.sourceCategoryId));

    sourcesNotExcluded.forEach((s) => allowedSourceIds.add(s.id));

    await game.settings.set(SETTINGS.MODULE_ID, "allowed-weapon-property-sources", Array.from(allowedSourceIds));
  }

  static getDocumentSourceId(doc: TAll5eDocuments): number | null {
    // items/spells path
    const dndbeyondSourceId = foundry.utils.getProperty(doc, "flags.ddbimporter.dndbeyond.sourceId");
    if (dndbeyondSourceId != null) return Number(dndbeyondSourceId);
    // monsters path
    const directSourceId = foundry.utils.getProperty(doc, "flags.ddbimporter.sourceId");
    if (directSourceId != null) return Number(directSourceId);
    // fallback: reverse-lookup system.source.book against CONFIG.DDB.sources
    const book = foundry.utils.getProperty(doc, "system.source.book") as string;
    if (book) {
      const match = CONFIG.DDB.sources.find((s) =>
        s.name === book || s.name === book.replace(" ", "-") || s.description === book,
      );
      if (match) return match.id;
    }
    return null;
  }

  static getDocumentSourceCategoryId(doc: TAll5eDocuments): number | null {
    // items/spells path
    const dndbeyondCatId = foundry.utils.getProperty(doc, "flags.ddbimporter.dndbeyond.sourceCategoryId");
    if (dndbeyondCatId != null) return Number(dndbeyondCatId);
    // monsters path
    const directCatId = foundry.utils.getProperty(doc, "flags.ddbimporter.sourceCategory");
    if (directCatId != null) return Number(directCatId);
    // derive from sourceId
    const sourceId = DDBSources.getDocumentSourceId(doc);
    if (sourceId != null) {
      const source = CONFIG.DDB.sources.find((s) => s.id === sourceId);
      if (source) return source.sourceCategoryId;
    }
    return null;
  }

  static getDocumentSourceIds(doc: TAll5eDocuments): number[] {
    const ids = new Set<number>();
    // spells store an array of sources
    const sources = foundry.utils.getProperty(doc, "flags.ddbimporter.sources");
    if (Array.isArray(sources)) {
      for (const s of sources) if (s?.sourceId != null) ids.add(Number(s.sourceId));
    }
    // items/monsters store a single source id
    const single = DDBSources.getDocumentSourceId(doc);
    if (single != null) ids.add(single);
    return [...ids];
  }

  static matchesSourceFilter(
    doc: TAll5eDocuments,
    { sourceIds, categoryIds }: { sourceIds?: number[]; categoryIds?: number[] },
  ): boolean {
    if (sourceIds?.length) {
      const docSourceId = DDBSources.getDocumentSourceId(doc);
      if (docSourceId != null && sourceIds.includes(docSourceId)) return true;
    }
    if (categoryIds?.length) {
      const docCatId = DDBSources.getDocumentSourceCategoryId(doc);
      if (docCatId != null && categoryIds.includes(docCatId)) return true;
    }
    return false;
  }

  static getDocumentSourceBookName(doc: TAll5eDocuments): string {
    const sourceId = DDBSources.getDocumentSourceId(doc);
    if (sourceId != null) {
      const source = CONFIG.DDB.sources.find((s) => s.id === sourceId);
      if (source) return source.description || source.name;
    }
    const book = foundry.utils.getProperty(doc, "system.source.book") as string;
    return book || "Unknown";
  }

  /**
   * The cover image for a source book, or null when DDB does not have one.
   *
   * A book with no cover comes back with the avatar directory and no file on the end
   * (`https://www.dndbeyond.com/avatars/`, currently about a fifth of the catalog) rather than an
   * empty string, so a plain truthiness check passes and the page renders a broken image.
   * @param {{ avatarURL?: string | null } | null} [source]  A DDB source book.
   */
  static getSourceCoverURL(source?: { avatarURL?: string | null } | null): string | null {
    const url = source?.avatarURL?.trim();
    if (!url) return null;
    const path = url.split(/[?#]/)[0];
    const file = path.slice(path.lastIndexOf("/") + 1);
    return file === "" ? null : url;
  }

  static getBooksInCategories(categoryIds: number[]): IDDBConfigSource[] {
    const books = CONFIG.DDB.sources.filter((book) => categoryIds.includes(book.sourceCategoryId));
    return books;
  }

  static getBookIdsInCategories(categories: number[]): number[] {
    const books = DDBSources.getBooksInCategories(categories);
    return books.map((book) => book.id);
  }

  // Basic Rules (1), PHB (2), br-2024 (148), PHB-2024 (145). Always in play,
  // as content in these books underpins everything else.
  static CoreSourceIds = [1, 2, 148, 145];

  /**
   * The flat set of source ids the user has chosen, across all chosen categories,
   * seeded with the core books.
   */
  static getChosenSourceIdSet({ includeCore = true, useOverride = true }: {
    includeCore?: boolean;
    useOverride?: boolean;
  } = {}): Set<number> {
    const sourceIds = new Set<number>(includeCore ? DDBSources.CoreSourceIds : []);
    for (const category of DDBSources.getChosenCategoriesAndBooks(useOverride)) {
      for (const sourceId of category.sourceIds) {
        sourceIds.add(sourceId);
      }
    }
    return sourceIds;
  }

  /**
   * Does a raw DDB definition (class, subclass, class feature, trait...) come from
   * one of the given source ids? Definitions without source data are allowed through
   * by default, as we can't judge them.
   */
  static isDefinitionInSourceIds(
    definition: IDDBBaseSourcesDefinition,
    allowedSourceIds: Set<number> | number[],
    { allowMissingSources = true }: { allowMissingSources?: boolean } = {},
  ): boolean {
    if (!definition.sources?.length) return allowMissingSources;
    const allowed = allowedSourceIds instanceof Set
      ? allowedSourceIds
      : new Set(allowedSourceIds);
    return definition.sources.some((source) => allowed.has(source.sourceId));
  }

  /** Bucket used by groupBySourceIds for definitions DDB gives no source. */
  static UNKNOWN_SOURCE_ID = 0;

  /**
   * The book a definition is primarily attributed to. DDB lists extra sources
   * for reprints and setting references; sourceType 1 is the actual book, so
   * prefer it and only fall back to the first entry when nothing is typed.
   */
  static getPrimarySource(definition: IDDBBaseSourcesDefinition | null | undefined): IDDBSource | null {
    const sources = definition?.sources ?? [];
    return sources.find((source) => source.sourceType === 1) ?? sources[0] ?? null;
  }

  /** The DDB source category owning a source id, or null when it is unknown. */
  static getSourceCategoryForSourceId(sourceId: number): IDDBConfigSourceCategory | null {
    const source = (CONFIG.DDB?.sources ?? []).find((s) => s.id == sourceId);
    if (!source) return null;
    return (CONFIG.DDB?.sourceCategories ?? []).find((c) => c.id === source.sourceCategoryId) ?? null;
  }

  /**
   * Break a single proxy payload down into one bucket per DDB source book,
   * filing each entry once for every source it lists.
   *
   * DDB can list several sources for one definition (a spell reprinted in a
   * later compendium keeps both, and most core content lists the SRD entry
   * first). The muncher's own source filter matches on any of them, so the
   * buckets deliberately overlap - a source's bucket is "everything a per-book
   * import of this book would pull", not "what DDB primarily attributes to it".
   * Bucketing on one source instead would leave books that only ever appear as
   * a secondary entry with no bucket at all.
   *
   * Entries with no source data go to UNKNOWN_SOURCE_ID
   */
  static groupBySourceIds<T>(
    entries: T[],
    getDefinition: (entry: T) => IDDBBaseSourcesDefinition | null | undefined,
  ): Map<number, T[]> {
    const grouped = new Map<number, T[]>();
    for (const entry of entries) {
      // one definition can repeat a source id with different sourceTypes
      const sourceIds = new Set((getDefinition(entry)?.sources ?? []).map((source) => source.sourceId));
      if (sourceIds.size === 0) sourceIds.add(DDBSources.UNKNOWN_SOURCE_ID);
      for (const sourceId of sourceIds) {
        const bucket = grouped.get(sourceId);
        if (bucket) bucket.push(entry);
        else grouped.set(sourceId, [entry]);
      }
    }
    return grouped;
  }

  static getChosenCategoriesAndBooks(useOverride = true): { categoryId: number; sourceIds: number[] }[] {
    const sourceIdArrays: { categoryId: number; sourceIds: number[] }[] = [];
    const sourceCategoryIds = DDBSources.getAllowedSourceCategoryIds();
    const overrideSources = useOverride ? DDBSources.getBookFilter().effective : [];

    for (const sourceCategoryId of sourceCategoryIds) {
      const sourceIds = DDBSources.getBookIdsInCategories([sourceCategoryId]);
      const filteredSourceIds = sourceIds.filter((id) => overrideSources.length === 0 || overrideSources.includes(id));
      if (filteredSourceIds.length === 0) continue;
      sourceIdArrays.push({
        categoryId: sourceCategoryId,
        sourceIds: filteredSourceIds,
      });
    }

    logger.debug(`DDBSources.getChosenCategoriesAndBooks`, {
      useOverride,
      sourceCategoryIds,
      overrideSources,
      sourceIdArrays,
    });

    return sourceIdArrays;
  }

}
