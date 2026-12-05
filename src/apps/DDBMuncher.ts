import {
  logger,
  PatreonHelper,
  MuncherSettings,
  Secrets,
  DDBCompendiumFolders,
  DDBSources,
  DDBCampaigns,
  utils,
} from "../lib/_module";
import { parseSpells } from "../muncher/spells";
import DDBFrameImporter from "../muncher/DDBFrameImporter";
import { downloadAdventureConfig } from "../muncher/adventure";
import AdventureMunch from "../muncher/adventure/AdventureMunch";
import ThirdPartyMunch from "../muncher/adventure/ThirdPartyMunch";
import { updateWorldMonsters, resetCompendiumActorImages } from "../muncher/tools";
import DDBSelectiveMonsterUpdate from "./DDBSelectiveMonsterUpdate";
import DDBMonsterFactory from "../parser/DDBMonsterFactory";
// the cache module, not MonsterTokenArt: that pulls in the monster parser and closes a module cycle
import { clearMonsterTokenArtCache } from "../parser/companions/types/MonsterTokenArtCache";
import { updateItemPrices } from "../muncher/prices";
import DDBAppV2 from "./DDBAppV2";
import DDBEncounterFactory from "../parser/DDBEncounterFactory";
import DDBDebugger from "./DDBDebugger";
import { SETTINGS } from "../config/_module";
import { diceApi, diceSource, canDownloadDice, diceEnabled, polyhedronActive } from "../hooks/init/ddbDice";
import DDBMuleHandler from "../muncher/DDBMuleHandler";
import DDBMunchRun from "../lib/DDBMunchRun";
import DDBCharacter from "../parser/DDBCharacter";
import DDBItemsImporter from "../muncher/DDBItemsImporter";
import DDBVehicleFactory from "../parser/DDBVehicleFactory";
import DDBSetup from "./DDBSetup";
import DDBCookie from "./DDBCookie";
import DDBMuncherLoader, { DDBMuncherLoadCancelled } from "./DDBMuncherLoader";
import DDBSourcePruner from "./DDBSourcePruner";
import DDBMapBrowser from "./DDBMapBrowser";
import DDBStickerBrowser from "./DDBStickerBrowser";
import DDBAdventureBrowser from "./DDBAdventureBrowser";
import DDBSourceBookBrowser from "./DDBSourceBookBrowser";
import SourceSelectionPreview from "./lib/SourceSelectionPreview";
import { ensureDDBConfig } from "../hooks/ready/ddbConfig";
import { isSpeciesKey, speciesKey, speciesRulesVersion } from "../lib/SpeciesIdentity";


interface IDDBMuncherContext extends
  // tabs is redeclared below with the project's IDDBTabs shape
  Omit<DeepPartial<foundry.applications.api.Application.RenderContext>, "tabs">,
  IMuncherSettings,
  ICharacterImportSettings,
  IEncounterSettings {
  // from super._prepareContext (DDBAppV2Context)
  tabs: IDDBTabs;

  // from _prepareEncounterContext
  encounter: {
    id: string | null;
    data: Record<string, any>;
    nameHtml?: string;
    summaryHtml?: string;
    charactersHtml?: string;
    monstersHtml?: string;
    difficultyHtml?: string;
    rewardsHtml?: string;
    progressHtml?: string;
  };
  availableCampaigns: any[];
  availableEncounters: any[];

  // from getCharacterMuncherSettings (_prepareCharacterContext)
  selectedClasses: any[];
  subclassSelection: any[];
  selectedSpecies: any[];
  rulesVersion: T5eRulesVersion;
  otherRulesVersion: T5eRulesVersion;
  classFilterEnabled: boolean;
  classMunchEnabled: boolean;
  speciesFilterEnabled: boolean;
  speciesMunchEnabled: boolean;

  // explicit assignments in _prepareContext
  searchTermMonster: string;
  searchTermItem: string;
  searchTermSpell: string;
  muleURL: string;
  characterId: string | null;
  useCharacterHomebrew: boolean;
  onlyCharacterHomebrew: boolean;
  characterOptionalClassFeatures: boolean;
  dontGrabExistingCharacterThings: boolean;
  categoryPresets: (ISourceCategoryPreset & { selected: boolean })[];

  // the Dice tab (_diceContext)
  dice: {
    enabled: boolean;
    running: boolean;
    dsnActive: boolean;
    // Dice So Nice or Polyhedron: something the picker's sets can be rolled in
    rendererActive: boolean;
    host: string | null;
    ownHost: boolean;
    canDownload: boolean;
  };
}

/**
 * Disable every munch/import start button in the muncher window.
 * Kept outside the class so it can run from a render as well as from a munch start: a re-render
 * mid-munch rebuilds the DOM with live buttons, and a second click then runs a second munch
 * concurrently against the same compendiums.
 */
function disableMunchButtons(element: HTMLElement): void {
  const buttonSelectors = [
    "button[id^=\"adventure-config-start\"]",
    "button[id^=\"munch-\"]",
  ];
  for (const selector of buttonSelectors) {
    for (const button of element.querySelectorAll<HTMLButtonElement>(selector)) {
      button.disabled = true;
    }
  }
}

export default class DDBMuncher extends DDBAppV2 {

  processErrors: any[] = [];
  subClassMap: Record<string, IDDBMuleSubclassDefinition[]> = {};

  // caption for the overall (third) progress bar per mule munch type
  static MULE_OVERALL_LABELS: Record<string, string> = {
    feat: "Feats",
    background: "Backgrounds",
    species: "Species",
    class: "Classes",
  };

  // Overall (third) progress bar state for mule runs, which span many
  // DDBMuleHandler invocations. The handler drives the primary and secondary
  // bars per invocation; this tracks the whole run across all sources.
  #muleOverall = { label: "", current: 0, total: 0 };
  #muleHasDocuments = false;
  // proxy warnings from the current class / feat / background / species munch, shown once each
  #muleWarnings = new Set<string>();

  homebrewClasses = new Set();
  encounterId: string | null = null;
  encounter: any = null;
  searchTermMonster = "";
  searchTermItem = "";
  searchTermSpell = "";
  muleURL = "";
  characterId: string | null = null;
  actor: TImporterActor | null = null;
  encounterFactory: DDBEncounterFactory;
  // window height before the import details overlay forced the window to grow,
  // restored when the overlay is dismissed. null when no munch is in progress.
  preMunchHeight: number | "auto" | null = null;

  // the loading dialog reporting first-render progress; null once the window is up, so the
  // re-renders that setting changes trigger report nothing
  loader: DDBMuncherLoader | null = null;

  // hover preview for the Source Selection buttons, built on first render and torn down on close
  #sourcePreview: SourceSelectionPreview | null = null;

  // steps reported to the loader: cookie check, Patreon check, then the four _prepareContext blocks
  static LOAD_STEPS = 6;

  // the open() in flight, so a second click while loading joins it rather than starting another
  static #opening: Promise<DDBMuncher | null> | null = null;

  /**
   * The rules version the character munch tabs are set to, shared by the class,
   * species, feat and background rules toggles. Falls back to the 5e system setting.
   */
  static getSelectedRulesVersion(): T5eRulesVersion {
    return DDBSources.getCharacterRulesVersion();
  }

  /**
   * The rules version an import limits its books to, for the source preview on a munch tab's
   * Sources and Cache button. The button's data-rules-scope names the setting that tab follows:
   * "content" for the spell, item and monster selector, "character" for the species, feat and
   * background toggle. Tabs with no scope are not filtered by rules version: vehicles, and classes,
   * whose munch sends every chosen book (2014-book subclasses of 2024 classes, 2014-only classes).
   * @param {HTMLElement} button the Sources and Cache button
   * @returns {T5eRulesVersion | null} the rules version to keep, or null for every book
   */
  static getSourcePreviewRules(button: HTMLElement): T5eRulesVersion | null {
    switch (button.dataset.rulesScope) {
      case "content": return DDBSources.getMunchRulesFilter();
      case "character": return DDBMuncher.getSelectedRulesVersion();
      default: return null;
    }
  }

  constructor({ loader = null }: { loader?: DDBMuncherLoader | null } = {}) {
    super();
    this.loader = loader;
    this.encounterFactory = new DDBEncounterFactory({
      notifier: this.notifier.bind(this),
    });

    const URL = utils.getSetting<string>("munching-policy-character-url");
    this.getCharacterId(URL);
  }

  /**
   * Open the muncher behind a loading dialog. Runs the cookie and Patreon checks, then the first
   * render, reporting each step to the dialog; a cancel from the dialog stops the sequence before
   * the window exists. An already-open muncher is brought to the front instead, and a call made
   * while one is loading joins that load.
   * @returns {Promise<DDBMuncher | null>}  The open muncher, or null when the sequence stopped
   *                                        (cancelled, failed a check, or errored).
   */
  static async open(): Promise<DDBMuncher | null> {
    const existing = foundry.applications.instances.get(DDBMuncher.DEFAULT_OPTIONS.id);
    if (existing instanceof DDBMuncher && existing.rendered) {
      existing.bringToFront();
      return existing;
    }
    if (DDBMuncher.#opening) return DDBMuncher.#opening;
    DDBMuncher.#opening = DDBMuncher.#openWithLoader().finally(() => {
      DDBMuncher.#opening = null;
    });
    return DDBMuncher.#opening;
  }

  static async #openWithLoader(): Promise<DDBMuncher | null> {
    const loader = await DDBMuncherLoader.open(DDBMuncher.LOAD_STEPS);
    try {
      loader.step("Checking your D&D Beyond cookie...");
      const cobaltStatus = await Secrets.checkCobalt();
      loader.checkCancelled();
      if (!cobaltStatus.success) {
        new DDBCookie({ callMuncher: true }).render(true);
        return null;
      }

      loader.step("Checking your Patreon key...");
      // opens the key change dialog itself (with callMuncher) when the key is bad
      const validKey = await PatreonHelper.isValidKey();
      loader.checkCancelled();
      if (!validKey) return null;

      // every source picker in the window reads CONFIG.DDB, which the ready hook can fail to load
      if (!(await ensureDDBConfig())) {
        logger.error("DDB Muncher cannot open: the D&D Beyond config could not be loaded from the proxy or the module's data/fallback-config.json");
        ui.notifications.error("DDB Muncher could not load the D&D Beyond configuration. Check your connection to the DDB Importer proxy and that the module's data folder is installed, then try again.");
        return null;
      }
      loader.checkCancelled();

      const muncher = new DDBMuncher({ loader });
      // rejects with DDBMuncherLoadCancelled if the user cancels during _prepareContext
      await muncher.render({ force: true });
      muncher.loader = null;
      return muncher;
    } catch (err) {
      if (err instanceof DDBMuncherLoadCancelled) {
        logger.debug("DDB Muncher load cancelled");
        return null;
      }
      logger.error("DDB Muncher failed to open", err);
      ui.notifications.error("DDB Muncher failed to open, see the console for details.");
      return null;
    } finally {
      // a no-op when Cancel or the window close already removed it
      await loader.close();
    }
  }

  /**
   * Report a first-render step to the loading dialog, stopping the render if the user cancelled.
   * @param {string} message  What the next await is waiting on.
   */
  #loadStep(message: string): void {
    if (!this.loader) return;
    this.loader.checkCancelled();
    this.loader.step(message);
  }


  /** @inheritDoc */
  static override DEFAULT_OPTIONS = {
    id: "ddb-importer-monsters",
    classes: ["sheet", "standard-form", "dnd5e2"],
    // `this`, not the class name: a #method naming the class makes tsc alias it, unset until after the body
    actions: {
      parseSpells: this.parseSpells,
      parseItems: this.parseItems,
      parseMonsters: this.parseMonsters,
      parseVehicles: this.parseVehicles,
      parseFrames: this.parseFrames,
      resetCompendiumActorImages: this.resetCompendiumActorImages,
      generateAdventureConfig: this.generateAdventureConfig,
      importAdventure: this.importAdventure,
      importThirdParty: this.importThirdParty,
      updateWorldActors: this.updateWorldMonsters,
      selectiveUpdateWorldActors: this.selectiveUpdateWorldMonsters,
      migrateCompendiumMonster: this.migrateCompendiumFolders,
      migrateCompendiumSpell: this.migrateCompendiumFolders,
      migrateCompendiumItem: this.migrateCompendiumFolders,
      setPricesXanathar: this.addItemPrices,
      importEncounter: this.importEncounter,
      openDebug: this.openDebug,
      regenerateStorage: this.regenerateStorage,
      parseFeats: this.parseFeats,
      parseBackgrounds: this.parseBackgrounds,
      parseClasses: this.parseClasses,
      parseSpecies: this.parseSpecies,
      openCoreSetup: this.openCoreSetup,
      openSourcePruner: this.openSourcePruner,
      openMapBrowser: this.openMapBrowser,
      openDicePicker: this.openDicePicker,
      openDiceSettings: this.openDiceSettings,
      openStickerBrowser: this.openStickerBrowser,
      openAdventureBrowser: this.openAdventureBrowser,
      openSourceBookBrowser: this.openSourceBookBrowser,
      toggleSourceBookView: this.toggleSourceBookView,
      applyCategoryPreset: this.applyCategoryPreset,
      closeDetails: this.closeDetails,
    },
    position: {
      width: 972,
      height: "auto" as const,
    },
    window: {
      icon: "fab fa-d-and-d-beyond",
      title: "MrPrimate's DDB Muncher",
      resizable: true,
      minimizable: true,
      subtitle: "",
    },
  };

  static override PARTS = {
    header: { template: "modules/ddb-importer/handlebars/muncher/header.hbs" },
    tabs: { template: "templates/generic/tab-navigation.hbs" },
    intro: {
      template: "modules/ddb-importer/handlebars/muncher/info/intro.hbs",
    },
    settings: {
      template: "modules/ddb-importer/handlebars/muncher/settings.hbs",
      templates: [
        "modules/ddb-importer/handlebars/muncher/settings/general.hbs",
        "modules/ddb-importer/handlebars/muncher/settings/sources.hbs",
        "modules/ddb-importer/handlebars/source-book-browser/category-presets.hbs",
        "modules/ddb-importer/handlebars/muncher/settings/deprecated.hbs",
      ],
    },
    munch: {
      template: "modules/ddb-importer/handlebars/muncher/munch.hbs",
      templates: [
        "modules/ddb-importer/handlebars/generic/tab-navigation.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/spells.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/items.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/monsters.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/monsters/main.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/monsters/settings.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/monsters/art.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/adventures.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/adventures/browser.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/adventures/legacy.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/maps.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/dice.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/encounters.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/characters.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/characters/settings.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/characters/feat.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/characters/backgrounds.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/characters/species.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/characters/class.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/source-selection.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/rules-selection.hbs",
        "modules/ddb-importer/handlebars/muncher/munch/characters/rules-selection.hbs",
      ],
    },
    tools: {
      template: "modules/ddb-importer/handlebars/muncher/tools.hbs",
      templates: [
        "modules/ddb-importer/handlebars/muncher/tools/tools.hbs",
        "modules/ddb-importer/handlebars/muncher/tools/compendiums.hbs",
      ],
    },
    help: { template: "modules/ddb-importer/handlebars/muncher/info/help.hbs" },
    details: { template: "modules/ddb-importer/handlebars/muncher/details.hbs" },
    footer: { template: "modules/ddb-importer/handlebars/muncher/footer.hbs" },
  };

  /** @override */
  override tabGroups = {
    sheet: "intro",
    settings: "general",
    munch: "spells",
    tools: "tools",
    monsters: "monsterMain",
    characters: "characterSettings",
    adventures: "adventureBrowser",
  };

  /** @override */
  _getTabs() {
    const tabs = this._markTabs({
      intro: {
        id: "intro", group: "sheet", label: "Intro", icon: "fas fa-info",
      },
      settings: {
        id: "settings", group: "sheet", label: "Settings", icon: "fas fa-cogs",
        tabs: {
          general: {
            id: "general", group: "settings", label: "General", icon: "fas fa-cog",
          },
          sources: {
            id: "sources", group: "settings", label: "Sources", icon: "fas fa-book",
          },
          deprecated: {
            id: "sourcesDeprecated", group: "settings", label: "Deprecated", icon: "fas fa-scroll-old",
          },
        },
      },
      munch: {
        id: "munch", group: "sheet", label: "Munch", icon: "fas fa-utensils",
        tabs: {
          spells: {
            id: "spells", group: "munch", label: "Spells", icon: "fas fa-magic",
          },
          items: {
            id: "items", group: "munch", label: "Items", icon: "fas fa-shield-alt",
          },
          monsters: {
            id: "monsters", group: "munch", label: "Monsters", icon: "fas fa-pastafarianism",
            tabs: {
              main: {
                id: "monsterMain", group: "monsters", label: "Monster Munch", icon: "fas fa-dragon",
              },
              settings: {
                id: "monsterSettings", group: "monsters", label: "Monster Configuration", icon: "fas fa-dungeon",
              },
              art: {
                id: "monsterArt", group: "monsters", label: "Monster Art", icon: "fas fa-image",
              },
            },
          },
          adventures: {
            id: "adventures", group: "munch", label: "Adventures", icon: "fas fa-book-reader",
            tabs: {
              browser: {
                id: "adventureBrowser", group: "adventures", label: "Browser", icon: "fas fa-book-open",
              },
              legacy: {
                id: "adventureLegacy", group: "adventures", label: "Legacy", icon: "fas fa-file-arrow-up",
              },
            },
          },
          maps: {
            id: "maps", group: "munch", label: "Maps", icon: "fas fa-map",
          },
          dice: {
            id: "dice", group: "munch", label: "Dice", icon: "fas fa-dice-d20",
          },
          encounters: {
            id: "encounters", group: "munch", label: "Encounters", icon: "fas fa-dungeon",
          },
          characters: {
            id: "characters", group: "munch", label: "Characters", icon: "fas fa-users ",
            tabs: {
              settings: {
                id: "characterSettings", group: "characters", label: "Settings", icon: "fas fa-cogs",
              },
              feat: {
                id: "characterFeat", group: "characters", label: "Feats", icon: "fas fa-star",
              },
              backgrounds: {
                id: "characterBackgrounds", group: "characters", label: "Backgrounds", icon: "fas fa-scroll",
              },
              species: {
                id: "characterSpecies", group: "characters", label: "Species", icon: "fas fa-dragon",
              },
              class: {
                id: "characterClass", group: "characters", label: "Classes", icon: "fas fa-hat-wizard",
              },
            },
          },
        },
      },
      tools: {
        id: "tools", group: "sheet", label: "Tools", icon: "fas fa-tools",
        tabs: {
          tools: {
            id: "tools", group: "tools", label: "Tools", icon: "fas fa-border-all",
          },
          compendiums: {
            id: "compendiums", group: "tools", label: "Compendiums", icon: "fas fa-atlas",
          },
        },
      },
      help: {
        id: "help", group: "sheet", label: "Help", icon: "fas fa-question",
      },
    });
    return tabs;
  }


  override _toggleNestedTabs() {
    const munch = this.element.querySelector(".munch-munch > [data-application-part=\"muncherTabs\"]");
    const munchActive = this.element.querySelector(".tab.active[data-group=\"munch\"]");
    if (munch && munchActive) {
      const hasNested = this.element.querySelector(
        ".tab.active[data-tab=\"monsters\"], .tab.active[data-tab=\"characters\"], .tab.active[data-tab=\"adventures\"]",
      );
      munch.classList.toggle("nested-tabs", !!hasNested);
    }
    super._toggleNestedTabs();
  }

  /* -------------------------------------------- */
  /*  Life-Cycle Handlers                         */
  /* -------------------------------------------- */

  /** @inheritDoc */
  override _onClose(options: foundry.applications.api.Application.RenderOptions) {
    super._onClose(options);
    this.#sourcePreview?.destroy();
    this.#sourcePreview = null;
  }

  /** @inheritDoc */
  override async _onRender(context: IDDBMuncherContext, options: foundry.applications.api.Application.RenderOptions) {
    await super._onRender(context, options);

    // a re-render mid-munch must not drop the height reserved for the overlay, nor hand back
    // live start buttons while the previous run is still writing
    if (this.preMunchHeight !== null) {
      this.element.classList.add("munching-active");
      disableMunchButtons(this.element);
    }

    this.#sourcePreview?.hide();
    this.#sourcePreview ??= new SourceSelectionPreview(
      (button) => MuncherSettings.getEffectiveSourceSelection({ rules: DDBMuncher.getSourcePreviewRules(button) }),
      () => void DDBMuncher.openSourceBookBrowser.call(this),
    );
    for (const button of this.element.querySelectorAll<HTMLElement>(".ddb-munch-sources-button")) {
      this.#sourcePreview.attach(button);
    }

    // custom listeners
    // multi-selects
    this.element.querySelector("#muncher-included-source-categories")?.addEventListener("change", (event) => {
      const categoryIds = DDBMuncher.getMultiSelectValues(event);
      this.queueSettingUpdate(async () => {
        await DDBSources.updateIncludedCategories(categoryIds);
        const sourceBookBrowser = foundry.applications.instances.get(DDBSourceBookBrowser.DEFAULT_OPTIONS.id);
        if (sourceBookBrowser instanceof DDBSourceBookBrowser && sourceBookBrowser.rendered) {
          await sourceBookBrowser.render();
        }
      }, {
        key: "munching-policy-muncher-included-source-categories",
      });
    });

    this.element.querySelector("#muncher-source-select")?.addEventListener("change", (event) => {
      const sourceIds = DDBMuncher.getMultiSelectValues(event);
      this.queueSettingUpdate(async () => DDBSources.updateSelectedSources(sourceIds), {
        key: "munching-policy-muncher-sources",
      });
    });

    this.element.querySelector("#muncher-monster-types-select")?.addEventListener("change", (event) => {
      const typeIds = DDBMuncher.getMultiSelectValues(event);
      this.queueSettingUpdate(async () => DDBSources.updateSelectedMonsterTypes(typeIds), {
        key: "munching-policy-muncher-monster-types",
      });
    });

    this.element.querySelector("#muncher-class-source-select")?.addEventListener("change", (event) => {
      const newClassIds = DDBMuncher.getMultiSelectValues(event).map((id) => parseInt(id));
      this.queueSettingUpdate(async () => {
        await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-character-classes", newClassIds);
        const currentSubclassMap = utils.getSetting<Record<string, number[]>>("munching-policy-character-subclasses") ?? {};
        const prunedSubclassMap: Record<string, number[]> = {};
        for (const classId of newClassIds) {
          if (currentSubclassMap[classId]) prunedSubclassMap[classId] = currentSubclassMap[classId];
        }
        await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-character-subclasses", prunedSubclassMap);
      }, { key: "munching-policy-character-classes" });
    });

    this.element.querySelector("#muncher-species-source-select")?.addEventListener("change", (event) => {
      const newSpeciesIds = DDBMuncher.getMultiSelectValues(event);
      this.queueSettingUpdate(async () => {
        await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-character-species", newSpeciesIds);
      }, { key: "munching-policy-character-species" });
    });

    this.element.querySelector("#muncher-class-select-core")?.addEventListener("click", async (event) => {
      event.preventDefault();
      const rulesVersion = DDBMuncher.getSelectedRulesVersion();
      const coreCategoryId = rulesVersion === "2014" ? 26 : 24;
      const coreSourceIds = new Set(
        CONFIG.DDB.sources
          .filter((s) => s.sourceCategoryId === coreCategoryId)
          .map((s) => s.id),
      );
      // ensure the core category is active in the source filter so core classes are visible
      await this.queueSettingUpdate(async () => {
        // read inside the write: a queued category change may have landed since the click
        const includedCategories = utils.getSetting<string[]>("munching-policy-muncher-included-source-categories")
          .map((id) => parseInt(id));
        if (includedCategories.includes(coreCategoryId)) return;
        await DDBSources.updateIncludedCategories([...includedCategories, coreCategoryId]);
      }, { render: false });
      const classes = await DDBMuleHandler.getList<IDDBMuleClassDefinition>("class", Array.from(coreSourceIds));
      const coreClassIds = classes
        .filter((klass) => klass.sources.some((s) => coreSourceIds.has(s.sourceId)))
        .filter((klass) => {
          const is2014 = DDBSources.homebrewIs2014(klass) ?? klass.sources.every((s) => DDBSources.is2014Source(s));
          return rulesVersion === "2014" ? is2014 : !is2014;
        })
        .map((klass) => klass.id);
      await this.queueSettingUpdate(async () => {
        const existing = utils.getSetting<number[]>("munching-policy-character-classes")
          .map((id) => parseInt(String(id)));
        const merged = Array.from(new Set([...existing, ...coreClassIds]));
        logger.info(`Select Core Classes: selecting ${coreClassIds.length} classes for ${rulesVersion}`, { coreClassIds, merged });
        await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-character-classes", merged);
      }, { key: "munching-policy-character-classes" });
    });

    // shared by the class, species, feat and background rules version selectors (same setting)
    this.element.querySelectorAll<HTMLSelectElement>(".muncher-character-rules-select").forEach((el) => {
      el.addEventListener("change", async (event) => {
        const value = (event.target as HTMLSelectElement).value;
        const current = DDBMuncher.getSelectedRulesVersion();
        const systemIsModern = utils.getSetting<string>("rulesVersion", "dnd5e") === "modern";
        const next: T5eRulesVersion = value === "2014" || value === "2024"
          ? value
          : (systemIsModern ? "2024" : "2014");
        let proceed: boolean | null = true;
        if (next === "2014" && systemIsModern) {
          proceed = await foundry.applications.api.DialogV2.confirm({
            rejectClose: false,
            window: { title: "Rules Version Warning" },
            content: `<p>You are switching to importing 2014 classes, subclasses and species, but your 5e system is set to modern/2024 rules. DDB now provides 2024 versions of the 2014 subclasses. Please be warned that importing a mix of 2014/2024 content into compendiums may result in odd behaviour.</p>`,
          });
        } else if (next === "2024" && !systemIsModern) {
          proceed = await foundry.applications.api.DialogV2.confirm({
            rejectClose: false,
            window: { title: "Rules Version Warning" },
            content: `<p>You are switching to importing 2024/5.5e classes, subclasses and species, but your 5e system is set to 2014/classic. Please be warned these might not work properly in your system.</p>`,
          });
        }
        if (!proceed) {
          // put the select back on the stored choice
          await this.render();
          return;
        }
        await this.queueSettingUpdate(async () => {
          await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-character-class-rules-version", value);
          // picks are of the old rules version's classes and species, so they cannot carry over
          if (next !== current) {
            await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-character-classes", []);
            await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-character-subclasses", {});
            await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-character-species", []);
            this.subClassMap = {};
          }
        }, { key: "munching-policy-character-class-rules-version" });
      });
    });

    this.element.querySelector("#muncher-open-sources-settings")?.addEventListener("click", (event) => {
      event.preventDefault();
      this.changeTab("settings", "sheet", {});
      this.changeTab("sources", "settings", {});
    });

    this.element.querySelectorAll(".ddb-subclass-select").forEach((el) => {
      el.addEventListener("change", (event) => {
        const el = event.currentTarget as HTMLElement | null;
        const classId = parseInt(el?.dataset.classId ?? "0");
        const selectedSubIds = DDBAppV2.getMultiSelectValues(event).map((id) => parseInt(id));
        this.queueSettingUpdate(async () => {
          // read the map inside the queued write: a sibling class' select may have just changed it
          const currentMap = utils.getSetting<Record<string, string[]>>("munching-policy-character-subclasses") ?? {};
          const nextMap = { ...currentMap, [classId]: selectedSubIds };
          await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-character-subclasses", nextMap);
          // keyed per class: a write for another class carries a different slice of the map
        }, { key: `munching-policy-character-subclasses.${classId}` });
      });
    });

    this.element.querySelector("#monster-munch-filter")?.addEventListener("change", async (event) => {
      this.searchTermMonster = (event.target as HTMLInputElement).value ?? "";
    });

    this.element.querySelector("#item-munch-filter")?.addEventListener("change", async (event) => {
      this.searchTermItem = (event.target as HTMLInputElement).value ?? "";
    });

    this.element.querySelector("#spell-munch-filter")?.addEventListener("change", async (event) => {
      this.searchTermSpell = (event.target as HTMLInputElement).value ?? "";
    });

    this.element.querySelectorAll("[id^='munching-selection-compendium-folders-'")?.forEach((folder) => {
      folder.addEventListener("change", async (event) => {
        await game.settings.set(SETTINGS.MODULE_ID, folder.id as any, (event.target as HTMLInputElement).value);
      });
    });

    this.element.querySelector("#munching-policy-force-spell-version")?.addEventListener("change", (event) => {
      const value = (event.target as HTMLSelectElement).value;
      this.queueSettingUpdate(async () => {
        await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-force-spell-version", value);
      }, { key: "munching-policy-force-spell-version", render: false });
    });

    this.element.querySelectorAll<HTMLSelectElement>(".muncher-content-rules-select").forEach((el) => {
      el.addEventListener("change", (event) => {
        const value = (event.target as HTMLSelectElement).value;
        // re-rendered so the selectors on the other munch tabs show the new value
        this.queueSettingUpdate(async () => {
          await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-content-rules-version", value);
        }, { key: "munching-policy-content-rules-version" });
      });
    });

    this.element.querySelector("#encounter-campaign-select")?.addEventListener("change", async (event) => {
      if (!context.tiers.supporter) return;
      const campaignId = (event.target as EventTarget & { _value?: string })._value ?? undefined;
      const encounters = await this.encounterFactory.filterEncounters(campaignId);
      const campaignSelected = campaignId && campaignId !== "";
      let encounterList = `<option value=""></option>`;
      encounters.forEach((encounter) => {
        encounterList += `<option value="${encounter.id}">${encounter.name}${
          campaignSelected || !encounter.campaign ? "" : ` (${encounter.campaign.name})`
        }</option>\n`;
      });
      const list = this.element.querySelector("#encounter-select");
      if (!list) return;
      list.innerHTML = encounterList;
      this.resetEncounter();
    });

    this.element.querySelector("#encounter-select")?.addEventListener("change", async (event) => {
      this.encounterId = (event.target as HTMLSelectElement).value ?? undefined;
      await this.render();
    });

    // watch the change of the muncher-policy-selector checkboxes
    this.element.querySelectorAll("fieldset :is(dnd5e-checkbox)").forEach((checkbox) => {
      checkbox.addEventListener("change", (event) => {
        const section = (event.target as HTMLInputElement).dataset.section;
        this.queueSettingUpdate(async () => MuncherSettings.updateMuncherSettings(event), { key: section });
      });
    });

    this.element.querySelector("input[name=muncher-character-url]")?.addEventListener("input", async (event) => {
      await this.#handleURLUpdate(event);
    });

  }


  /* -------------------------------------------- */
  /*  Event Listeners and Handlers                */
  /* -------------------------------------------- */

  /** @inheritDoc */
  override changeTab(tab: any, group: any, options: any) {
    super.changeTab(tab, group, options);
    if (["munch"].includes(group)) {
      this._toggleNestedTabs();
    }
  }

  async _prepareEncounterContext(context: IDDBMuncherContext): Promise<IDDBMuncherContext> {
    context.encounter = {
      id: null,
      data: {},
    };
    if (!context.tiers.supporter) {
      return foundry.utils.mergeObject(context, {
        availableCampaigns: [],
        availableEncounters: [],
      });
    }

    context.availableCampaigns = await DDBCampaigns.getAvailableCampaigns();
    context.availableEncounters = await this.encounterFactory.filterEncounters();
    if (!this.encounterId) return context;
    this.encounter = await this.encounterFactory.parseEncounter(this.encounterId);
    if (!this.encounter) return context;

    context.availableEncounters = context.availableEncounters.map((encounter) => {
      encounter.selected = encounter.id === this.encounterId;
      return encounter;
    });

    const missingCharacters = this.encounter.missingCharacters
      ? `fa-times-circle' style='color: red`
      : `fa-check-circle' style='color: green`;
    const missingMonsters = this.encounter.missingMonsters
      ? `fa-times-circle' style='color: red`
      : `fa-check-circle' style='color: green`;

    const goodCharacters = this.encounter.goodCharacterData.map((character: any) => `${character.name}`).join(", ");
    const goodMonsters = this.encounter.goodMonsterIds.map((monster: any) => `${monster.name}`).join(", ");
    const neededCharactersHTML = this.encounter.missingCharacters
      ? ` <span style="color: red"> Missing ${
        this.encounter.missingCharacterData.length
      }: ${this.encounter.missingCharacterData.map((character: any) => character.name).join(", ")}</span>`
      : "";
    const neededMonstersHTML = this.encounter.missingMonsters
      ? ` <span style="color: red"> Missing ${
        this.encounter.missingMonsterIds.length
      }. DDB Id's: ${this.encounter.missingMonsterIds.map((monster: any) => monster.ddbId).join(", ")}</span>`
      : "";

    context.encounter.nameHtml = `<i class='fas fa-check-circle' style='color: green'></i> <b>Encounter:</b> ${this.encounter.name}`;
    if (this.encounter.summary && this.encounter.summary.trim() !== "") {
      context.encounter.summaryHtml = `<i class='fas fa-check-circle' style='color: green'></i> <b>Summary:</b> ${this.encounter.summary}`;
    }
    if (this.encounter.goodCharacterData.length > 0 || this.encounter.missingCharacterData.length > 0) {
      context.encounter.charactersHtml = `<i class='fas ${missingCharacters}'></i> <b>Characters:</b> ${goodCharacters}${neededCharactersHTML}`;
    }
    if (this.encounter.goodMonsterIds.length > 0 || this.encounter.missingMonsterIds.length > 0) {
      context.encounter.monstersHtml = `<i class='fas ${missingMonsters}'></i> <b>Monsters:</b> ${goodMonsters}${neededMonstersHTML}`;
    }
    context.encounter.difficultyHtml = `<i class='fas fa-check-circle' style='color: green'></i> <b>Difficulty:</b> <span style="color: ${this.encounter.difficulty.color}">${this.encounter.difficulty.name}</span>`;
    if (this.encounter.rewards && this.encounter.rewards.trim() !== "") {
      context.encounter.rewardsHtml = `<i class='fas fa-check-circle' style='color: green'></i> <b>Rewards:</b> ${this.encounter.rewards}`;
    }

    context.encounter.progressHtml = this.encounter.inProgress
      ? `<i class='fas fa-times-circle' style='color: red'></i> <b>In Progress:</b> <span style="color: red"> Encounter in progress on <a href="https://www.dndbeyond.com/combat-tracker/${this.encounterId}">D&D Beyond!</a></span>`
      : `<i class='fas fa-check-circle' style='color: green'></i> <b>In Progress:</b> No`;

    context.encounter.id = this.encounterId;
    context.encounter.data = this.encounter;

    return context;
  }


  async _prepareCharacterContext(context: IDDBMuncherContext): Promise<IDDBMuncherContext> {
    const characterContext = await MuncherSettings.getCharacterMuncherSettings(this);
    context = foundry.utils.mergeObject(context, characterContext);
    return context;
  }

  override async _prepareContext(options: any): Promise<IDDBMuncherContext> {
    let context: IDDBMuncherContext = MuncherSettings.getMuncherSettings() as IDDBMuncherContext;
    context = foundry.utils.mergeObject(context, MuncherSettings.getCharacterImportSettings());
    context = foundry.utils.mergeObject(context, MuncherSettings.getEncounterSettings());
    this.#loadStep("Loading campaigns and encounters...");
    context = await this._prepareEncounterContext(context);
    this.#loadStep("Loading class and species lists...");
    context = await this._prepareCharacterContext(context);

    if (this.encounter) {
      context.encounterConfig = context.encounterConfig.map((setting) => {
        if (setting.name === "encounter-import-policy-use-ddb-save") setting.enabled = this.encounter.inProgress;
        return setting;
      });
    }
    this.#loadStep("Loading compendium indexes...");
    context = foundry.utils.mergeObject(await super._prepareContext(options), context, { inplace: false }) as unknown as IDDBMuncherContext;
    this.#loadStep("Building the muncher window...");
    context.searchTermMonster = this.searchTermMonster;
    context.searchTermItem = this.searchTermItem;
    context.searchTermSpell = this.searchTermSpell;
    context.muleURL = this.muleURL;
    context.characterId = this.characterId;
    context.useCharacterHomebrew = utils.getSetting<boolean>("munching-policy-character-fetch-homebrew");
    context.onlyCharacterHomebrew = utils.getSetting<boolean>("munching-policy-character-only-homebrew");
    context.characterOptionalClassFeatures = utils.getSetting<boolean>("munching-policy-character-optional-class-features");
    context.dontGrabExistingCharacterThings = utils.getSetting<boolean>("munching-policy-character-dont-grab-existing");
    context.categoryPresets = DDBSourceBookBrowser.getCategoryPresetContext();
    context.dice = DDBMuncher._diceContext();
    logger.debug("Muncher: _prepareContext", context);
    return context;
  }

  /**
   * The Dice tab: whether the integration is on, which dice modules (Dice So Nice, Polyhedron) can
   * roll the sets, and which module runs the dice library.
   */
  static _diceContext(): IDDBMuncherContext["dice"] {
    const api = diceApi();
    const host = api?.host ?? null;
    // without a running library (integration just turned on, not reloaded yet) ask Foundry
    const dsnActive = api ? !!api.dsnActive : !!game.modules.get("dice-so-nice")?.active;
    return {
      enabled: diceEnabled(),
      running: !!api,
      dsnActive,
      rendererActive: dsnActive || polyhedronActive(),
      host,
      ownHost: !host || host === SETTINGS.MODULE_ID,
      canDownload: canDownloadDice(),
    };
  }

  /** @override */

  override async _preparePartContext(partId: string, context: any) {
    switch (partId) {
      default: {
        context.tab = context.tabs[partId];
        break;
      }
    };
    return context;
  }


  /** A munch is running or its details overlay is still up (cleared when the overlay is dismissed). */
  get isMunching(): boolean {
    return this.preMunchHeight !== null;
  }

  /**
   * A render replaces the part's DOM, which takes the progress overlay with it while the import
   * carries on underneath. Renders queued behind setting writes (a checkbox, a category change
   * from the Sources and Cache window) therefore wait until the overlay has been dismissed.
   */
  protected override canRunQueuedRender(): boolean {
    if (this.isMunching) return false;
    return super.canRunQueuedRender();
  }

  _disableButtons() {
    disableMunchButtons(this.element);
    const progressElement = this.element.querySelector(".ddb-overlay");
    if (progressElement) progressElement.classList.remove("munching-invalid");

    // a previous run's status text and bar positions are still in the pane, and rows this
    // run never writes to would keep showing them
    this.clearDetails();
    const detailsElement = this.element.querySelector(".ddb-muncher-details");
    if (detailsElement) detailsElement.classList.remove("munching-details-hidden");
    const okayButton = this.element.querySelector("#munch-details-okay");
    if (okayButton) okayButton.classList.add("munching-hidden");
    this._expandForDetails();
  }

  /**
   * Reserve enough window height for the import details overlay. The overlay is
   * absolutely positioned so it can't grow an auto-height window by itself, and
   * the short tabs (feats, backgrounds, species) are shorter than the dialog.
   */
  _expandForDetails() {
    if (!this.element) return;
    if (this.preMunchHeight === null) this.preMunchHeight = this.position.height;
    this.element.classList.add("munching-active");
    // re-run positioning so the frame picks up the reserved min-height and the
    // top offset is re-clamped against the viewport
    this.setPosition({ height: "auto" });
  }

  /** Drop the reserved height and put the window back to the size it had before munching. */
  _restoreAfterDetails() {
    if (!this.element) return;
    this.element.classList.remove("munching-active");
    const height = this.preMunchHeight ?? "auto";
    this.preMunchHeight = null;
    this.setPosition({ height });
  }

  _enableButtons() {
    this.clearProgressBars();
    const okayButton = this.element.querySelector("#munch-details-okay") as HTMLButtonElement | null;
    if (okayButton) {
      okayButton.classList.remove("munching-hidden");
      okayButton.disabled = false;
    }
    const progressElement = this.element.querySelector(".ddb-overlay");
    if (progressElement) progressElement.classList.add("munching-invalid");
  }

  static async closeDetails(this: DDBMuncher, _event: any, _target: any) {
    const detailsElement = this.element.querySelector(".ddb-muncher-details");
    if (detailsElement) detailsElement.classList.add("munching-details-hidden");
    this.clearDetails();
    this._restoreAfterDetails();
    this._doEnableButtons();
  }

  _doEnableButtons() {
    const cobalt = Secrets.getCobalt() != "";
    if (!cobalt) return;
    const tier = PatreonHelper.getPatreonTier();
    const tiers = PatreonHelper.calculateAccessMatrix(tier);

    const buttonSelectors = [
      "button[id^=\"adventure-config-start\"]",
      "button[id^=\"munch-spells-start\"]",
      "button[id^=\"munch-items-start\"]",
      "button[id^=\"munch-adventure-config-start\"]",
      "button[id^=\"munch-adventure-import-start\"]",
      "button[id^=\"munch-adventure-third-party-start\"]",
      "button[id^=\"munch-migrate-compendium-monster\"]",
      "button[id^=\"munch-migrate-compendium-spell\"]",
      "button[id^=\"munch-migrate-compendium-item\"]",
      "button[id^=\"munch-reset-images\"]",
      "button[id^=\"munch-xanathar-price\"]",
      "button[id^=\"munch-world-monster-update\"]",
      "button[id^=\"munch-world-monster-selective-update\"]",
      "button[id^=\"munch-regenerate-storage\"]",
      "button[id^=\"munch-open-core-setup\"]",
      "button[id^=\"munch-adventure-open\"]",
    ];

    if (tiers.all) {
      buttonSelectors.push("button[id^=\"munch-monsters-start\"]");
      buttonSelectors.push("button[id^=\"munch-source-select\"]");
      buttonSelectors.push("button[id^=\"munch-encounter-start\"]");
    }
    if (tiers.supporter) {
      buttonSelectors.push("button[id^=\"munch-frames-start\"]");
    }
    if (tiers.experimentalMid) {
      buttonSelectors.push("button[id^=\"munch-vehicles-start\"]");
      buttonSelectors.push("button[id^=\"munch-species-start\"]");
      buttonSelectors.push("button[id^=\"munch-feats-start\"]");
      buttonSelectors.push("button[id^=\"munch-classes-start\"]");
      buttonSelectors.push("button[id^=\"munch-backgrounds-start\"]");
      buttonSelectors.push("button[id^=\"munch-maps-open\"]");
      buttonSelectors.push("button[id^=\"munch-stickers-open\"]");
    }

    buttonSelectors.forEach((selector) => {
      const buttons = this.element.querySelectorAll(selector) as NodeListOf<HTMLButtonElement>;
      buttons.forEach((button) => {
        button.disabled = false;
      });
    });

    const progressElement = this.element.querySelector(".ddb-overlay");
    if (progressElement) progressElement.classList.add("munching-invalid");
  }

  /** Above this many included source categories a munch is slow and pulls in a lot of content, so ask first. */
  static MAX_RECOMMENDED_SOURCE_CATEGORIES = 3;

  /**
   * Warns when more source categories are included than recommended and lets the user open the
   * source selector instead of munching. Only the categories the selector shows are counted: hidden
   * ones are kept silently by the presets and the user cannot untick them. Resolves true when the
   * munch should go ahead.
   */
  async #confirmSourceCategoryCount(): Promise<boolean> {
    // runs before the details overlay opens, so declining leaves the window as it was; the buttons
    // are off meanwhile so a second click cannot start a munch while this one waits or asks
    if (this.element) disableMunchButtons(this.element);
    let accepted: boolean;
    try {
      accepted = await this.#sourceCategoryCountAccepted();
    } catch (error) {
      // the warning is advisory: a failure to count must not block the munch
      logger.error("Source category count check failed", error);
      return true;
    }
    if (!accepted) this._doEnableButtons();
    return accepted;
  }

  /** The settings wait and the warning itself; resolves true to munch. */
  async #sourceCategoryCountAccepted(): Promise<boolean> {
    // a category change a moment ago may still be writing; count after it lands
    await this.awaitSettingUpdates();
    const includedIds = new Set(DDBSources.getIncludedCategoryIds());
    const categoryNames = DDBSources.getDisplaySourceCategories()
      .filter((category) => includedIds.has(category.id))
      // DDB sends entity-encoded names ("D&amp;D Beyond Drops")
      .map((category) => utils.htmlToDoc(category.name).body.textContent ?? category.name)
      .sort((a, b) => a.localeCompare(b));
    if (categoryNames.length <= DDBMuncher.MAX_RECOMMENDED_SOURCE_CATEGORIES) return true;

    const list = categoryNames.map((name) => `<li>${foundry.utils.escapeHTML(name)}</li>`).join("");
    const choice = await foundry.applications.api.DialogV2.wait({
      rejectClose: false,
      modal: true,
      window: { title: "Many Source Categories Selected" },
      position: { width: 520 },
      content: `<p>You have ${categoryNames.length} source categories selected. Munching more than ${DDBMuncher.MAX_RECOMMENDED_SOURCE_CATEGORIES} at once is not recommended: it is recommended you do small targetted imports.</p>
        <ul>${list}</ul>`,
      buttons: [
        { action: "adjust", label: "Adjust Categories", icon: "fas fa-book-open", default: true, callback: () => "adjust" },
        { action: "continue", label: "Continue Anyway", icon: "fas fa-play", callback: () => "continue" },
      ],
    }) as "adjust" | "continue" | null;

    if (choice === "adjust") await DDBMuncher.openSourceBookBrowser.call(this);
    return choice === "continue";
  }

  static #emptyImportMessage(type: string, dontGrabExisting = false): string {
    if (dontGrabExisting) {
      return `No new ${type} were available to import. "Don't grab existing things" skips entries already imported. Check your selections and import settings.`;
    }
    return `No ${type} were available to import. Check your selections and import settings.`;
  }

  /**
   * Names the requested feats or backgrounds the proxy could not add to the mule because
   * D&D Beyond does not list them for this account, so a partial import is not mistaken for
   * a parsing failure.
   */
  static #unavailableMessage(type: string, ids: Set<number>, catalog: IDDBMuleFeatDefinition[]): string | null {
    if (ids.size === 0) return null;
    // repeatable feats list one catalog entry per instance under the same name
    const names = [...new Set(catalog.filter((definition) => ids.has(definition.id)).map((definition) => definition.name))]
      .sort((a, b) => a.localeCompare(b));
    logger.info(`${type} entries unavailable to this D&D Beyond account`, { ids: [...ids], names });
    const count = names.length > 0 ? names.length : ids.size;
    const shown = names.slice(0, 10).join(", ");
    const more = names.length > 10 ? ` and ${names.length - 10} more` : "";
    const list = shown ? `: ${shown}${more}` : "";
    return `${count} ${type}${count === 1 ? " was" : "s were"} not imported because D&D Beyond does not make ${count === 1 ? "it" : "them"} available to this account (your own purchases and content shared through the character's campaign)${list}.`;
  }

  /** Shows each new proxy warning from a mule run once and keeps it for the final result. */
  #collectMuleWarnings(muleHandler: DDBMuleHandler) {
    for (const warning of muleHandler.warnings) {
      if (this.#muleWarnings.has(warning)) continue;
      this.#muleWarnings.add(warning);
      ui.notifications.warn(warning);
    }
  }

  /**
   * Adds the collected mule warnings to a munch result notice. A null notice means the errors
   * were already reported and stays null; the warnings were shown as they arrived.
   */
  #withMuleWarnings(notice: string | null | undefined): string | null | undefined {
    if (notice === null || this.#muleWarnings.size === 0) return notice;
    const warnings = [...this.#muleWarnings].join(" ");
    return notice ? `${notice} ${warnings}` : `Import finished. ${warnings}`;
  }

  /** Keep notices and existing error details from being overwritten by completion text. */
  #notifyImportResult(message: string, notice?: string | null) {
    if (notice === null) return;
    if (notice) ui.notifications.info(notice);
    this.notifier(notice ?? message, { nameField: true });
    this.notifier("");
  }

  static async parseMonsters(this: DDBMuncher, _event: any, _target: any) {
    if (!(await this.#confirmSourceCategoryCount())) return;
    try {
      logger.info("Munching monsters!");
      this._disableButtons();
      // a category or class change a moment ago may still be writing; read settings after it lands
      await this.awaitSettingUpdates();
      // shape-shift forms look up other monsters' art; an earlier miss may be munched by now
      clearMonsterTokenArtCache();
      const monsterFactory = new DDBMonsterFactory({
        notifier: this.notifier.bind(this),
        notifierV2: this.notifierV2.bind(this),
        useRulesFilter: true,
      });
      const result = await monsterFactory.processIntoCompendium(undefined, this.searchTermMonster);
      const count = Array.isArray(result) ? result.length : result;
      this.#notifyImportResult(`Finished importing ${count} monsters!`,
        count === 0 ? DDBMuncher.#emptyImportMessage("monsters") : undefined);
    } catch (error) {
      logger.error(error);
      if (error instanceof Error) logger.error(error.stack);
      // without this a failed download looks exactly like an import that matched nothing
      const message = `Monster import failed: ${utils.errorMessage(error)}`;
      ui.notifications.error(message);
      this.notifier(message, { nameField: true });
    } finally {
      this._enableButtons();
    }
  }

  static async parseVehicles(this: DDBMuncher, _event: any, _target: any) {
    if (!(await this.#confirmSourceCategoryCount())) return;
    try {
      logger.info("Munching vehicles!");
      this._disableButtons();
      // a category or class change a moment ago may still be writing; read settings after it lands
      await this.awaitSettingUpdates();
      const vehicleFactory = new DDBVehicleFactory({
        notifier: this.notifier.bind(this),
        notifierV2: this.notifierV2.bind(this),
      });
      const result = await vehicleFactory.processIntoCompendium(undefined, this.searchTermMonster);
      const count = Array.isArray(result) ? result.length : result;
      this.#notifyImportResult(`Finished importing ${count} vehicles!`,
        count === 0 ? DDBMuncher.#emptyImportMessage("vehicles") : undefined);
    } catch (error) {
      logger.error(error);
      if (error instanceof Error) logger.error(error.stack);
      // without this a failed download looks exactly like an import that matched nothing
      const message = `Vehicle import failed: ${utils.errorMessage(error)}`;
      ui.notifications.error(message);
      this.notifier(message, { nameField: true });
    } finally {
      this._enableButtons();
    }
  }

  static async parseSpells(this: DDBMuncher, _event: any, _target: any) {
    if (!(await this.#confirmSourceCategoryCount())) return;
    try {
      logger.info("Munching spells!");
      this._disableButtons();
      // a category or class change a moment ago may still be writing; read settings after it lands
      await this.awaitSettingUpdates();
      const result = await parseSpells({
        notifier: this.notifier.bind(this),
        notifierV2: this.notifierV2.bind(this),
        searchFilter: this.searchTermSpell,
        useRulesFilter: true,
      });
      this.#notifyImportResult("Finished importing spells!",
        result.length === 0 ? DDBMuncher.#emptyImportMessage("spells") : undefined);
    } catch (error) {
      logger.error(error);
      if (error instanceof Error) logger.error(error.stack);
      // without this a failed download looks exactly like an import that matched nothing
      const message = `Spell import failed: ${utils.errorMessage(error)}`;
      ui.notifications.error(message);
      this.notifier(message, { nameField: true });
    } finally {
      this._enableButtons();
    }
  }


  static async parseItems(this: DDBMuncher, _event: any, _target: any) {
    if (!(await this.#confirmSourceCategoryCount())) return;
    try {
      logger.info("Munching items!");
      this._disableButtons();
      // a category or class change a moment ago may still be writing; read settings after it lands
      await this.awaitSettingUpdates();
      const result = await DDBItemsImporter.fetchAndImportItems({
        notifier: this.notifier.bind(this),
        notifierV2: this.notifierV2.bind(this),
        searchFilter: this.searchTermItem,
        useRulesFilter: true,
      });
      this.#notifyImportResult("Finished importing items!",
        (result?.length ?? 0) === 0 ? DDBMuncher.#emptyImportMessage("items") : undefined);
    } catch (error) {
      logger.error(error);
      if (error instanceof Error) logger.error(error.stack);
      // without this a failed download looks exactly like an import that matched nothing
      const message = `Item import failed: ${utils.errorMessage(error)}`;
      ui.notifications.error(message);
      this.notifier(message, { nameField: true });
    } finally {
      this._enableButtons();
    }
  }


  static async parseFrames(this: DDBMuncher, _event: any, _target: any) {
    try {
      logger.info("Munching frames!");
      this._disableButtons();
      await this.awaitSettingUpdates();
      const result = await DDBFrameImporter.parseFrames(this.notifierV2.bind(this));
      const notice = result === 0 ? DDBMuncher.#emptyImportMessage("frames") : undefined;
      if (notice) ui.notifications.info(notice);
      this.notifierV2({
        section: "name",
        message: notice ?? `Finished importing ${result} frames!`,
        progress: { current: result, total: result },
        clear: true,
      });
    } catch (error) {
      logger.error(error);
      if (error instanceof Error) logger.error(error.stack);
    } finally {
      this._enableButtons();
    }
  }

  #startMuleOverallProgress(label: string, total: number) {
    this.#muleOverall = { label, current: 0, total };
    this.#notifyMuleOverallProgress();
  }

  // homebrew work is only sized after the subclass maps load, so the total can grow mid-run
  #addMuleOverallProgressTotal(count: number) {
    this.#muleOverall.total += count;
    this.#notifyMuleOverallProgress();
  }

  #advanceMuleOverallProgress(detail = "") {
    this.#muleOverall.current = Math.min(this.#muleOverall.current + 1, this.#muleOverall.total);
    this.#notifyMuleOverallProgress(detail);
  }

  #notifyMuleOverallProgress(detail = "") {
    const { label, current, total } = this.#muleOverall;
    if (total <= 0) return;
    this.notifierV2({
      progress: { current, total },
      section: "overall",
      message: detail ? `${label}: ${detail}` : label,
      progressBar: "overall",
      suppress: true,
    });
  }

  async #processClassMunching(options: IDDBMuleHandlerOptions) {
    const muleHandler = new DDBMuleHandler(options);

    try {
      await muleHandler.process();
    } finally {
      this.#collectMuleWarnings(muleHandler);
    }
    this.#muleHasDocuments ||= muleHandler.hasImportableDocuments;

    logger.debug(`Mule processed`, {
      muleHandler,
      options: foundry.utils.deepClone(options),
    });
  }

  /** The existing subclass ids for the rules version a class imports as, empty when none were read. */
  static #existingSubclassIdsFor(
    existing: Partial<Record<T5eRulesVersion, Set<number>>>,
    klass: IDDBMuleClassDefinition,
  ): Set<number> {
    return existing[DDBSources.definitionIs2014(klass) ? "2014" : "2024"] ?? new Set<number>();
  }

  async #parseHomebrewClassesWithMule({ baseOptions, classList, onlyHomebrew, subclassSelections = {}, dontGrabExisting = false, existingSubclassIds = {} }: {
    baseOptions: IDDBMuleHandlerOptions;
    classList: IDDBMuleClassDefinition[];
    onlyHomebrew?: boolean;
    subclassSelections?: Record<string, number[]>;
    dontGrabExisting?: boolean;
    existingSubclassIds?: Partial<Record<T5eRulesVersion, Set<number>>>;
  }) {
    logger.info(`Processing ${this.homebrewClasses.size} classes with homebrew subclasses`, {
      homebrewClasses: Array.from(this.homebrewClasses),
    });
    // a class's subclass picks hold homebrew and official ids alike: with any picks, only the picked
    // homebrew subclasses are munched (an empty picker means all of them)
    const homebrewSubclassesFor = (klass: IDDBMuleClassDefinition) => {
      const selectedSubIds = (subclassSelections[klass.id] ?? subclassSelections[String(klass.id)] ?? [])
        .map((id) => parseInt(String(id)));
      const existingIds = DDBMuncher.#existingSubclassIdsFor(existingSubclassIds, klass);
      return (this.subClassMap[klass.id] ?? [])
        .filter((subKlass) => subKlass.isHomebrew)
        .filter((subKlass) => selectedSubIds.length === 0 || selectedSubIds.includes(parseInt(String(subKlass.id))))
        .filter((subKlass) => !(dontGrabExisting && existingIds.has(parseInt(String(subKlass.id)))));
    };
    // size the homebrew portion of the overall bar up-front: one unit per
    // filter chunk, mirroring the per-class subclass filtering below
    const sliceSize = 3;
    const homebrewChunkCount = Array.from(this.homebrewClasses).reduce((count: number, chunkClassId) => {
      const klass = classList.find((c) => c.id === chunkClassId);
      if (!klass) return count;
      const subClassCount = homebrewSubclassesFor(klass).length;
      return count + Math.ceil(subClassCount / sliceSize);
    }, 0);
    this.#addMuleOverallProgressTotal(homebrewChunkCount);
    const options = foundry.utils.deepClone(baseOptions);
    for (const classId of this.homebrewClasses) {
      const klass = classList.find((c) => c.id === classId);
      if (!klass) {
        logger.warn(`Homebrew class ${classId} not found in class list, skipping`, { classList });
        continue;
      }
      const version = (DDBSources.homebrewIs2014(klass) ?? klass.sources.every((s) => DDBSources.is2014Source(s))) ? "2014" : "2024";
      logger.debug("Munching homebrew subclasses for class", {
        classId,
        klass,
        homebrewClasses: Array.from(this.homebrewClasses),
        classList,
        version,
      });
      options.homebrew = true;
      options.onlyHomebrew = onlyHomebrew;
      options.classId = klass.id;
      this.autoRotateMessage("class", klass.name.toLowerCase());
      logger.info(`Munching class ${klass.name} (${klass.id}) Homebrew subclasses`);

      const subClasses = homebrewSubclassesFor(klass);

      if (subClasses.length === 0) {
        logger.info(`Skipping homebrew subclasses for class ${klass.name} (${klass.id}): none picked, or all already exist`);
        continue;
      }

      for (let i = 0; i < subClasses.length; i += sliceSize) {
        const filterIds = subClasses.slice(i, i + sliceSize).map((sc) => sc.id);
        options.filterIds = filterIds;

        logger.debug("Munching homebrew subclasses for class with filter", {
          classId,
          klass,
          version,
          filterIds,
          start: i,
          end: i + filterIds.length,
          subClasses,
        });

        this.notifierV2({
          section: "name",
          message: `Munching for ${klass.name} from ${i}-${i + filterIds.length} homebrew subclasses...`,
        });
        try {
          await this.#processClassMunching(options);
          logger.debug(`Munch Complete for class ${klass.name} for homebrew`, {
            options: foundry.utils.deepClone(options),
          });
        } catch (error) {
          logger.error(error);
          if (error instanceof Error) logger.error(error.stack);
          this.processErrors.push({
            className: klass.name,
            classId: klass.id,
            filterIds,
            category: "Homebrew",
            error: utils.errorMessage(error),
            message: `Class ${klass.name} (${klass.id} from ${i}-${i + filterIds.length}) for homebrew subclasses`,
          });
        }
        this.#advanceMuleOverallProgress(`${klass.name} (Homebrew)`);
      }
    }
  }

  async #parseOfficialClassesWithMule({ sourceIdArrays, baseOptions, classList, subclassSelections, dontGrabExisting = false, existingSubclassIds = {} }: {
    sourceIdArrays: { categoryId: number; sourceIds: number[] }[];
    baseOptions: IDDBMuleHandlerOptions;
    classList: IDDBMuleClassDefinition[];
    subclassSelections?: Record<string, number[]>;
    dontGrabExisting?: boolean;
    existingSubclassIds?: Partial<Record<T5eRulesVersion, Set<number>>>;
  }) {
    for (const sourceIdArray of sourceIdArrays) {
      const category = CONFIG.DDB.sourceCategories.find((c) => c.id === sourceIdArray.categoryId);
      const options = foundry.utils.deepClone(baseOptions);

      for (const klass of classList) {
        this.autoRotateMessage("class", klass.name.toLowerCase());
        logger.info(`Munching class ${klass.name} (${klass.id}) in ${category?.name ?? sourceIdArray.categoryId}`);
        options.classId = klass.id;
        const selections = subclassSelections ?? {};
        const selectedSubIds = (selections[klass.id] ?? selections[String(klass.id)] ?? [])
          .map((id) => parseInt(String(id)));
        options.filterIds = selectedSubIds;

        if (dontGrabExisting) {
          // build an explicit list of only the missing subclasses (empty filterIds would mean "all")
          const allSubIds = (this.subClassMap[klass.id] ?? []).map((sc) => parseInt(String(sc.id)));
          const baseSubIds = selectedSubIds.length > 0 ? selectedSubIds : allSubIds;
          const existingIds = DDBMuncher.#existingSubclassIdsFor(existingSubclassIds, klass);
          const missingSubIds = baseSubIds.filter((id) => !existingIds.has(id));
          if (missingSubIds.length === 0) {
            logger.info(`Skipping class ${klass.name} (${klass.id}): all in-scope subclasses already exist`);
            this.#advanceMuleOverallProgress(`${klass.name} (${category?.name ?? sourceIdArray.categoryId}, skipped)`);
            continue;
          }
          options.filterIds = missingSubIds;
        }

        const version = (DDBSources.homebrewIs2014(klass) ?? klass.sources.every((s) => DDBSources.is2014Source(s))) ? "2014" : "2024";
        const subClasses = this.subClassMap[klass.id];
        const subClassSources = new Set(subClasses.map((subKlass) => subKlass.sources.map((s) => s.sourceId)).flat());
        const sources = foundry.utils.deepClone(sourceIdArray.sourceIds)
          .filter((sourceId) => subClassSources.has(sourceId));

        if (sources.length === 0) {
          logger.info(`No subclasses in selected sources for class ${klass.name} (${klass.id} - ${version}) in ${category?.name ?? sourceIdArray.categoryId}, skipping`, {
            sources,
            subClassSources,
            allowHomebrew: options.homebrew,
            onlyHomebrew: options.onlyHomebrew,
            homebrewClasses: this.homebrewClasses,
            subClasses,
            subClassMap: this.subClassMap,
            version,
            klass,
            originalSources: sourceIdArray.sourceIds,
          });
          this.#advanceMuleOverallProgress(`${klass.name} (${category?.name ?? sourceIdArray.categoryId}, skipped)`);
          continue;
        }

        options.sources = sources;

        this.notifierV2({
          section: "name",
          message: `Munching for ${klass.name} from ${sources.length} sources in the ${category?.name ?? sourceIdArray.categoryId} category...`,
        });
        try {
          await this.#processClassMunching(options);
          logger.debug(`Munch Complete for class ${klass.name} in ${category?.name ?? sourceIdArray.categoryId}`, {
            sourceIdArray,
            options: foundry.utils.deepClone(options),
          });
        } catch (error) {
          logger.error(error);
          if (error instanceof Error) logger.error(error.stack);
          this.processErrors.push({
            className: klass.name,
            classId: klass.id,
            category: category?.name ?? sourceIdArray.categoryId,
            error: utils.errorMessage(error),
            message: `Class ${klass.name} (${klass.id}) in ${category?.name ?? sourceIdArray.categoryId}`,
          });
        }
        this.#advanceMuleOverallProgress(`${klass.name} (${category?.name ?? sourceIdArray.categoryId})`);
      }
    }
  }


  async _parseClassesWithMule() {
    this.#muleHasDocuments = false;
    this.#muleWarnings.clear();
    // callers check this, guard here so the id stays narrowed across awaits
    const characterId = this.characterId;
    if (!characterId) {
      ui.notifications.error("You must enter a valid D&D Beyond character URL to import classes.");
      return;
    }
    // prepare sources to munch from
    const allowHomebrew = utils.getSetting<boolean>("munching-policy-character-fetch-homebrew");
    const onlyHomebrew = utils.getSetting<boolean>("munching-policy-character-only-homebrew");
    const sourceIdArrays = DDBSources.getChosenCategoriesAndBooks();
    // union of every chosen book (plus core), used to filter content that is not
    // partitioned per category run, e.g. optional class features
    const allSourceIds = DDBSources.getChosenSourceIdSet();

    const baseOptions: IDDBMuleHandlerOptions = {
      characterId,
      homebrew: false,
      onlyHomebrew: false,
      type: "class",
      ddbMuncher: this,
      optionalClassFeatures: utils.getSetting<boolean>("munching-policy-character-optional-class-features"),
      optionSourceIds: Array.from(allSourceIds),
    };

    const allowedClassIds = utils.getSetting<number[]>("munching-policy-character-classes")
      .map((id) => parseInt(String(id)));

    if (allowedClassIds.length === 0) {
      return "Select at least one class to munch.";
    }

    const subclassSelections = utils.getSetting<Record<string, number[]>>("munching-policy-character-subclasses") ?? {};

    const dontGrabExisting = utils.getSetting<boolean>("munching-policy-character-dont-grab-existing");

    // determine classes to parse
    const { isOffered } = await DDBMuleHandler.getOfferedClassFilter(DDBMuncher.getSelectedRulesVersion());
    const classList = (await DDBMuleHandler.getList<IDDBMuleClassDefinition>("class", Array.from(allSourceIds)))
      .filter((c) => allowedClassIds.includes(c.id))
      .filter((c) => isOffered(c));
    if (classList.length === 0) return DDBMuncher.#emptyImportMessage("classes");

    // "Don't grab existing things": the subclass ids already in the compendium, per rules version, as
    // the 2024 class munch also offers the 2014 classes DDB has no 2024 version of
    const existingSubclassIds: Partial<Record<T5eRulesVersion, Set<number>>> = {};
    if (dontGrabExisting) {
      const versions = new Set(classList.map((klass) => (DDBSources.definitionIs2014(klass) ? "2014" : "2024") as T5eRulesVersion));
      for (const version of versions) {
        existingSubclassIds[version] = await DDBMuleHandler.getExistingSubclassIds(version);
      }
    }

    logger.info(`Found ${classList.length} classes to munch`, {
      classList,
      allSourceIds,
      allowedClassIds,
      baseOptions,
    });

    this.processErrors = [];
    // rebuilt for every munch: the subclass lists come from the session memo in
    // getSubclassesCached, which is keyed on account and campaign, so a map kept from an earlier
    // render could hold another account's or campaign's subclasses
    this.homebrewClasses = new Set();
    this.subClassMap = {};

    // one unit per class per source category;
    this.#startMuleOverallProgress(
      DDBMuncher.MULE_OVERALL_LABELS.class,
      onlyHomebrew ? 0 : sourceIdArrays.length * classList.length,
    );

    try {
      // determine campaign id for the character to fetch appropriate subclass list
      this.autoRotateMessage("class");
      const campaignId = await DDBMuleHandler.getMuleCampaignId(characterId);

      // generate subclasses to parse (parallel, using the cached helper)
      await Promise.all(classList.map(async (klass) => {
        const version = (DDBSources.homebrewIs2014(klass) ?? klass.sources.every((s) => DDBSources.is2014Source(s)))
          ? "2014"
          : "2024";
        this.subClassMap[klass.id] = await DDBMuleHandler.getSubclassesCached({
          className: klass.name,
          classId: klass.id,
          rulesVersion: version,
          includeHomebrew: true,
          campaignId,
        });
        if (this.subClassMap[klass.id].some((subKlass) => subKlass.isHomebrew)) {
          this.homebrewClasses.add(klass.id);
        }
      }));

      if (!onlyHomebrew) {
        await this.#parseOfficialClassesWithMule({ sourceIdArrays, baseOptions, classList, subclassSelections, dontGrabExisting, existingSubclassIds });
      }

      if (allowHomebrew && this.homebrewClasses.size > 0) {
        await this.#parseHomebrewClassesWithMule({ baseOptions, classList, onlyHomebrew, subclassSelections, dontGrabExisting, existingSubclassIds });
      }
    } finally {
      this.stopAutoRotateMessage();
      if (this.processErrors.length > 0) {
        this.notifier(`Errors during munching: ${this.processErrors.length}`, { nameField: true });
        this.notifier(this.processErrors.map((e) => `${e.message}: ${e.error}`).join(" & "), { message: true });
        logger.error("Process Errors:", {
          processErrors: this.processErrors,
          this: this,
        });
      }
    }
    if (this.processErrors.length > 0) return null;
    if (!this.#muleHasDocuments) return this.#withMuleWarnings(DDBMuncher.#emptyImportMessage("classes", dontGrabExisting));
    return this.#withMuleWarnings(undefined);
  }

  async _parseWithMule(type: "feat" | "background" | "species") {
    this.#muleHasDocuments = false;
    this.#muleWarnings.clear();
    const homebrew = utils.getSetting<boolean>("munching-policy-character-fetch-homebrew");
    const onlyHomebrew = utils.getSetting<boolean>("munching-policy-character-only-homebrew");
    const baseOptions: IDDBMuleHandlerOptions = {
      characterId: this.characterId,
      homebrew: false,
      onlyHomebrew: false,
      type,
      ddbMuncher: this,
    };
    const sourceIdArrays = DDBSources.getChosenCategoriesAndBooks();

    // Keep unavailable selections in the filter: no matches must never become an all-species request.
    const dontGrabExisting = utils.getSetting<boolean>("munching-policy-character-dont-grab-existing");
    const rulesVersion = DDBMuncher.getSelectedRulesVersion();
    const savedSpecies = type === "species"
      ? utils.getSetting<string[]>("munching-policy-character-species")
      : [];
    // Species always go out as explicit keys: the proxy treats an empty list as every species of
    // both rules versions, and an empty selection means every species the picker lists.
    const speciesFilterActive = type === "species";
    let speciesList: IDDBMuleSpeciesDefinition[] = [];
    const selectedSpeciesKeys = savedSpecies;
    let existingSpeciesKeys = new Set<string>();
    if (type === "species") baseOptions.speciesKeys = [];
    if (speciesFilterActive) {
      const catalogue = await DDBMuleHandler.getList<IDDBMuleSpeciesDefinition>("species", null);
      if (!savedSpecies.every(isSpeciesKey)) {
        throw new Error("Invalid species selection. Clear the saved selections and select species again.");
      }
      speciesList = catalogue.filter((sp) => speciesRulesVersion(sp) === rulesVersion);
      if (savedSpecies.length > 0 && !speciesList.some((sp) => savedSpecies.includes(speciesKey(sp) ?? ""))) {
        return "No selected species are available in the catalogue. Please reselect species.";
      }
      if (dontGrabExisting) {
        // the full catalogue resolves older compendium entries that carry no entityRaceTypeId
        existingSpeciesKeys = await DDBMuleHandler.getExistingSpeciesKeys(rulesVersion, catalogue);
      }
    }

    // feats and backgrounds are filtered to the selected rules version, and (optionally) to
    // whatever is not already in the compendium. Both mule flows filter on the catalog entry id.
    let featBgActive = type === "feat" || type === "background";
    let catalog: IDDBMuleFeatDefinition[] = [];
    let existingFeatBgIds = new Set<number>();
    if (featBgActive) {
      try {
        // the /proxy/feats and /proxy/backgrounds endpoints ignore sources and return the full catalog
        catalog = await DDBMuleHandler.getList<IDDBMuleFeatDefinition>(type, null);
      } catch (error) {
        logger.warn(`Failed to fetch ${type} list for filtering, munching everything instead`, error);
        featBgActive = false;
      }
      if (featBgActive && dontGrabExisting) {
        existingFeatBgIds = type === "feat"
          ? await DDBMuleHandler.getExistingFeatIds(rulesVersion)
          : await DDBMuleHandler.getExistingBackgroundIds(rulesVersion);
      }
    }
    const isDefinition2014 = (definition: IDDBMuleFeatDefinition) => DDBSources.homebrewIs2014(definition)
      ?? (definition.sources.length > 0 && definition.sources.every((s) => DDBSources.is2014Source(s)));
    const matchesRulesVersion = (definition: IDDBMuleFeatDefinition) =>
      (rulesVersion === "2014" ? isDefinition2014(definition) : !isDefinition2014(definition));

    const processErrors = [];
    const unavailableIds = new Set<number>();

    // one unit per source book plus one for the homebrew pass
    const plannedSourceCount = onlyHomebrew
      ? 0
      : sourceIdArrays.reduce((count, sourceIdArray) => count + sourceIdArray.sourceIds.length, 0);
    const homebrewPassPlanned = homebrew || onlyHomebrew;
    this.#startMuleOverallProgress(
      DDBMuncher.MULE_OVERALL_LABELS[type],
      plannedSourceCount + (homebrewPassPlanned ? 1 : 0),
    );

    try {
      this.autoRotateMessage(type);
      for (const sourceIdArray of sourceIdArrays) {
        if (onlyHomebrew) continue;
        const category = CONFIG.DDB.sourceCategories.find((c) => c.id === sourceIdArray.categoryId);
        const options: IDDBMuleHandlerOptions = foundry.utils.deepClone(baseOptions);

        // one book per call
        const totalSources = sourceIdArray.sourceIds.length;
        for (const [index, sourceId] of sourceIdArray.sourceIds.entries()) {
          options.sources = [sourceId];
          const sourceName = CONFIG.DDB.sources.find((s) => s.id === sourceId)?.description ?? `source ${sourceId}`;

          if (speciesFilterActive) {
            const sourceSpeciesKeys = speciesList
              .filter((sp) => sp.sources.some((source) => source.sourceId === sourceId))
              .map(speciesKey)
              .filter((key): key is string => key !== null)
              .filter((key) => selectedSpeciesKeys.length === 0 || selectedSpeciesKeys.includes(key))
              .filter((key) => !dontGrabExisting || !existingSpeciesKeys.has(key));
            if (sourceSpeciesKeys.length === 0) {
              this.#advanceMuleOverallProgress(`${sourceName} (skipped)`);
              continue;
            }
            options.speciesKeys = [...new Set(sourceSpeciesKeys)];
          }

          if (featBgActive) {
            let sourceEntryIds = catalog
              .filter((definition) => matchesRulesVersion(definition))
              .filter((definition) => definition.sources.some((s) => s.sourceId === sourceId))
              .map((definition) => definition.id);
            if (dontGrabExisting) {
              sourceEntryIds = sourceEntryIds.filter((id) => !existingFeatBgIds.has(id));
            }
            // an empty filterIds would mean "everything" to the proxy, so skip the source instead
            if (sourceEntryIds.length === 0) {
              this.#advanceMuleOverallProgress(`${sourceName} (skipped)`);
              continue;
            }
            options.filterIds = sourceEntryIds;
          }

          const muleHandler = new DDBMuleHandler(options);
          this.notifierV2({
            section: "name",
            message: `Munching from ${sourceName} (${index + 1}/${totalSources}) in the ${category?.name ?? sourceIdArray.categoryId} category...`,
          });
          try {
            await muleHandler.process();
            this.#muleHasDocuments ||= muleHandler.hasImportableDocuments;
            for (const id of muleHandler.unavailableIds) unavailableIds.add(id);

            logger.debug(`Partial Munch Complete for ${type} in ${category?.name ?? sourceIdArray.categoryId}`, {
              muleHandler,
              sourceId,
              options: foundry.utils.deepClone(options),
            });
          } catch (error) {
            logger.error(error);
            if (error instanceof Error) logger.error(error.stack);
            processErrors.push({
              type,
              category: category?.name ?? sourceIdArray.categoryId,
              error: utils.errorMessage(error),
              sourceId,
              message: `${type} in ${category?.name ?? sourceIdArray.categoryId}, with sourceId ${sourceId}`,
            });
          } finally {
            this.#collectMuleWarnings(muleHandler);
          }
          this.#advanceMuleOverallProgress(sourceName);
        }

        logger.debug(`Munch Complete for ${type} in ${category?.name ?? sourceIdArray.categoryId}`, {
          sourceIdArray,
          options: foundry.utils.deepClone(options),
        });

      }

      let runHomebrew = homebrew || onlyHomebrew;
      let homebrewSpeciesKeys: string[] = [];
      if (runHomebrew && speciesFilterActive) {
        homebrewSpeciesKeys = speciesList.filter((sp) => sp.isHomebrew)
          .map(speciesKey)
          .filter((key): key is string => key !== null)
          .filter((key) => selectedSpeciesKeys.length === 0 || selectedSpeciesKeys.includes(key))
          .filter((key) => !dontGrabExisting || !existingSpeciesKeys.has(key));
        // The proxy treats an empty list as all eligible species.
        if (homebrewSpeciesKeys.length === 0) {
          logger.debug("Skipping homebrew species pass: nothing new to munch");
          runHomebrew = false;
        }
      }

      let homebrewFeatBgIds: number[] = [];
      if (runHomebrew && featBgActive) {
        homebrewFeatBgIds = catalog
          .filter((definition) => definition.isHomebrew)
          .filter((definition) => matchesRulesVersion(definition))
          .map((definition) => definition.id);
        if (dontGrabExisting) {
          homebrewFeatBgIds = homebrewFeatBgIds.filter((id) => !existingFeatBgIds.has(id));
        }
        if (homebrewFeatBgIds.length === 0) {
          logger.debug(`Skipping homebrew ${type} pass: nothing new to munch`);
          runHomebrew = false;
        }
      }

      if (runHomebrew) {
        const options: IDDBMuleHandlerOptions = foundry.utils.deepClone(baseOptions);
        options.homebrew = true;
        options.onlyHomebrew = onlyHomebrew;
        if (speciesFilterActive && homebrewSpeciesKeys.length > 0) {
          options.speciesKeys = [...new Set(homebrewSpeciesKeys)];
        }
        if (featBgActive && homebrewFeatBgIds.length > 0) {
          options.filterIds = homebrewFeatBgIds;
        }
        const muleHandler = new DDBMuleHandler(options);
        this.notifierV2({
          section: "name",
          message: `Munching from Homebrew category for ${type}...`,
        });
        try {
          await muleHandler.process();
          this.#muleHasDocuments ||= muleHandler.hasImportableDocuments;
          for (const id of muleHandler.unavailableIds) unavailableIds.add(id);

          logger.debug(`Munch Complete for ${type} in Homebrew`, {
            muleHandler,
            homebrew,
            onlyHomebrew,
            options: foundry.utils.deepClone(options),
          });
        } catch (error) {
          logger.error(error);
          if (error instanceof Error) logger.error(error.stack);
          processErrors.push({
            type,
            category: "Homebrew",
            error: utils.errorMessage(error),
            message: `${type} in Homebrew`,
          });
        } finally {
          this.#collectMuleWarnings(muleHandler);
        }
      }
      if (homebrewPassPlanned) {
        this.#advanceMuleOverallProgress(runHomebrew ? "Homebrew" : "Homebrew (skipped)");
      }
    } finally {
      this.stopAutoRotateMessage();
      if (processErrors.length > 0) {
        this.notifier(`Errors during munching: ${processErrors.length}`, { nameField: true });
        this.notifier(processErrors.map((e) => `${e.message}: ${e.error}`).join(" & "), { message: true });
        logger.error("Process Errors:", processErrors);
      }
    }
    if (processErrors.length > 0) return null;
    const unavailableNotice = DDBMuncher.#unavailableMessage(type, unavailableIds, catalog);
    if (!this.#muleHasDocuments) {
      const emptyNotice = DDBMuncher.#emptyImportMessage(type === "species" ? "species" : `${type}s`, dontGrabExisting);
      return this.#withMuleWarnings(unavailableNotice ? `${emptyNotice} ${unavailableNotice}` : emptyNotice);
    }
    // the notice replaces the "Finished importing" text, so say the import finished
    return this.#withMuleWarnings(unavailableNotice ? `Import finished. ${unavailableNotice}` : undefined);
  }

  static async parseFeats(this: DDBMuncher, _event: any, _target: any) {
    if (!this.characterId) {
      ui.notifications.error("You must enter a valid D&D Beyond character URL to import feats.");
      return;
    }
    if (!(await this.#confirmSourceCategoryCount())) return;
    try {
      logger.info("Munching feats!");
      this._disableButtons();
      // a category or class change a moment ago may still be writing; read settings after it lands
      await this.awaitSettingUpdates();
      // one run for the whole button press: each mule batch joins it
      const notice = await DDBMunchRun.wrap("feats", () => this._parseWithMule("feat"));
      this.#notifyImportResult("Finished importing feats!", notice);
    } catch (error) {
      logger.error(error);
      if (error instanceof Error) logger.error(error.stack);
      // without this a failed download looks exactly like an import that matched nothing
      const message = `Feat import failed: ${utils.errorMessage(error)}`;
      ui.notifications.error(message);
      this.notifier(message, { nameField: true });
    } finally {
      this._enableButtons();
    }
  }

  static async parseBackgrounds(this: DDBMuncher, _event: any, _target: any) {
    if (!this.characterId) {
      ui.notifications.error("You must enter a valid D&D Beyond character URL to import backgrounds.");
      return;
    }
    if (!(await this.#confirmSourceCategoryCount())) return;
    try {
      logger.info("Munching backgrounds!");
      this._disableButtons();
      // a category or class change a moment ago may still be writing; read settings after it lands
      await this.awaitSettingUpdates();
      // one run for the whole button press: each mule batch joins it
      const notice = await DDBMunchRun.wrap("backgrounds", () => this._parseWithMule("background"));
      this.#notifyImportResult("Finished importing backgrounds!", notice);
    } catch (error) {
      logger.error(error);
      if (error instanceof Error) logger.error(error.stack);
      // without this a failed download looks exactly like an import that matched nothing
      const message = `Background import failed: ${utils.errorMessage(error)}`;
      ui.notifications.error(message);
      this.notifier(message, { nameField: true });
    } finally {
      this._enableButtons();
    }
  }

  static async parseClasses(this: DDBMuncher, _event: any, _target: any) {
    if (!this.characterId) {
      ui.notifications.error("You must enter a valid D&D Beyond character URL to import classes.");
      return;
    }
    if (!(await this.#confirmSourceCategoryCount())) return;
    try {
      logger.info("Munching classes!");
      this._disableButtons();
      // a category or class change a moment ago may still be writing; read settings after it lands
      await this.awaitSettingUpdates();
      // one run for the whole button press: each class and subclass batch joins it
      const notice = await DDBMunchRun.wrap("classes", () => this._parseClassesWithMule());
      this.#notifyImportResult("Finished importing classes!", notice);
    } catch (error) {
      logger.error(error);
      if (error instanceof Error) logger.error(error.stack);
      // without this a failed download looks exactly like an import that matched nothing
      const message = `Class import failed: ${utils.errorMessage(error)}`;
      ui.notifications.error(message);
      this.notifier(message, { nameField: true });
    } finally {
      this._enableButtons();
    }
  }

  static async parseSpecies(this: DDBMuncher, _event: any, _target: any) {
    if (!this.characterId) {
      ui.notifications.error("You must enter a valid D&D Beyond character URL to import species.");
      return;
    }
    if (!(await this.#confirmSourceCategoryCount())) return;
    try {
      logger.info("Munching species!");
      this._disableButtons();
      // a category or class change a moment ago may still be writing; read settings after it lands
      await this.awaitSettingUpdates();
      // one run for the whole button press: each mule batch joins it
      const notice = await DDBMunchRun.wrap("species", () => this._parseWithMule("species"));
      this.#notifyImportResult("Finished importing species!", notice);
    } catch (error) {
      logger.error(error);
      if (error instanceof Error) logger.error(error.stack);
      // without this a failed download looks exactly like an import that matched nothing
      const message = `Species import failed: ${utils.errorMessage(error)}`;
      ui.notifications.error(message);
      this.notifier(message, { nameField: true });
    } finally {
      this._enableButtons();
    }
  }

  static async generateAdventureConfig(this: DDBMuncher, _event: any, _target: any) {
    try {
      logger.info("Generating adventure config!");
      await downloadAdventureConfig();
      this.notifier(`Downloading config file`, { nameField: true });
      this.notifier("");
    } catch (error) {
      logger.error(error);
      if (error instanceof Error) logger.error(error.stack);
    }
  }

  static async importAdventure(this: DDBMuncher, _event: any, _target: any) {
    try {
      logger.info("Generating adventure config!");
      this._disableButtons();
      await this.awaitSettingUpdates();

      const importFile = this.element.querySelector<HTMLInputElement>(`#munch-adventure-file`)?.files?.[0];
      if (!importFile) {
        throw new Error("No adventure file selected");
      }

      const adventureMuncher = new AdventureMunch({
        importFile,
        notifierV2: this.notifierV2.bind(this),
      });

      await adventureMuncher.importAdventure();

    } catch (error) {
      logger.error(error);
      if (error instanceof Error) logger.error(error.stack);
    } finally {
      this.notifierV2({ progress: { current: 1, total: 1 }, message: "", progressBar: "primary", clear: true });
      this._enableButtons();
    }
  }

  static async importThirdParty(this: DDBMuncher, _event: any, _target: any) {
    new ThirdPartyMunch().render(true);
  }

  static async openMapBrowser(this: DDBMuncher, _event: any, _target: any) {
    new DDBMapBrowser().render({ force: true });
  }

  static async openDicePicker(this: DDBMuncher, _event: any, _target: any) {
    const api = diceApi();
    if (!api) return;
    // ddb-importer's own copy picks its source by tier; another module's copy is given ours
    await api.openPicker(api.host === SETTINGS.MODULE_ID ? {} : { source: diceSource(canDownloadDice()) });
  }

  /** The dice library's settings window: display settings and the Dice So Nice integration switches. */
  static async openDiceSettings(this: DDBMuncher, _event: any, _target: any) {
    await diceApi()?.openSettings();
  }

  static async openStickerBrowser(this: DDBMuncher, _event: any, _target: any) {
    await DDBStickerBrowser.open();
  }

  static async openAdventureBrowser(this: DDBMuncher, _event: any, _target: any) {
    new DDBAdventureBrowser().render({ force: true });
  }

  static async openSourceBookBrowser(this: DDBMuncher, _event?: Event, _target?: HTMLElement): Promise<void> {
    await DDBSourceBookBrowser.open({
      // the muncher is resolved when the write happens rather than captured here: this window may
      // have been closed and reopened by then, and queueing against the dead instance would leave
      // the live one showing categories it no longer has
      queueCategoryUpdate: async (update, key = "munching-policy-muncher-included-source-categories") => {
        const muncher = foundry.applications.instances.get(DDBMuncher.DEFAULT_OPTIONS.id);
        if (!(muncher instanceof DDBMuncher) || !muncher.rendered) return false;
        // sharing the muncher's queue keeps both windows' writes in one order, and a munch started
        // right afterwards drains that queue before it reads its settings
        await muncher.queueSettingUpdate(update, { key });
        return true;
      },
    });
  }

  static async applyCategoryPreset(this: DDBMuncher, _event: Event, target: HTMLElement): Promise<void> {
    const choice = DDBSourceBookBrowser.getCategoryPresetChoice(target);
    if (!choice) return;
    this.queueSettingUpdate(async () => {
      await DDBSources.applyCategoryPreset(choice.presetId, choice.mode);
      const sourceBookBrowser = foundry.applications.instances.get(DDBSourceBookBrowser.DEFAULT_OPTIONS.id);
      if (sourceBookBrowser instanceof DDBSourceBookBrowser && sourceBookBrowser.rendered) {
        await sourceBookBrowser.render();
      }
    }, {
      key: "munching-policy-muncher-included-source-categories",
    });
  }

  static async toggleSourceBookView(this: DDBMuncher, _event: Event, _target: HTMLElement): Promise<void> {
    const showCovers = utils.getSetting<boolean>("muncher-show-source-book-covers");
    await game.settings.set(SETTINGS.MODULE_ID, "muncher-show-source-book-covers", !showCovers);
    await this.render();
  }

  static async updateWorldMonsters(this: DDBMuncher, _event: any, _target: any) {
    try {
      logger.info("Updating world monsters!");
      this._disableButtons();
      // the world-update checkboxes write through the queue; read them after the writes land
      await this.awaitSettingUpdates();
      await updateWorldMonsters();
    } catch (error) {
      logger.error(error);
      if (error instanceof Error) logger.error(error.stack);
    } finally {
      this._enableButtons();
    }
  }

  static async selectiveUpdateWorldMonsters(_event: any, _target: any) {
    new DDBSelectiveMonsterUpdate().render({ force: true });
  }

  static async migrateCompendiumFolders(this: DDBMuncher, _event: any, target: any) {
    let type = null as TCompendiumTypes | null;
    switch (target.id) {
      case "munch-migrate-compendium-monster":
        type = "monster";
        break;
      case "munch-migrate-compendium-spell":
        type = "spell";
        break;
      case "munch-migrate-compendium-item":
        type = "item";
        break;
      // no default
    }
    if (!type) return;
    try {
      logger.info(`Migrating ${type} compendium`);
      this._disableButtons();
      this.notifier(`Begin migration.... this might take some considerable time, please wait...`, { nameField: true });
      await DDBCompendiumFolders.migrateExistingCompendium(type);
      this.notifier(`Migrating complete.`, true as unknown as NotifierV1Props);
    } catch (error) {
      logger.error(error);
      if (error instanceof Error) logger.error(error.stack);
    } finally {
      this._enableButtons();
    }
  }

  static async resetCompendiumActorImages(this: DDBMuncher, _event: any, _target: any) {
    try {
      logger.info("Resetting compendium actor images");
      this._disableButtons();
      const results = await resetCompendiumActorImages();
      const notifyString = `Reset ${results.length} compendium actors.`;
      this.notifier(notifyString, { nameField: true });
    } catch (error) {
      logger.error(error);
      if (error instanceof Error) logger.error(error.stack);
    } finally {
      this._enableButtons();
    }
  }

  static async addItemPrices(this: DDBMuncher, _event: any, _target: any) {
    try {
      logger.info("Checking to see if items need prices...");
      this._disableButtons();
      await this.awaitSettingUpdates();
      const results = await updateItemPrices();
      const notifyString = `Added ${results.length} prices to items.`;
      this.notifier(notifyString, { nameField: true });
    } catch (error) {
      logger.error(error);
      if (error instanceof Error) logger.error(error.stack);
    } finally {
      this._enableButtons();
    }
  }

  resetEncounter() {
    // encounter elements are only present when the encounter tab has rendered
    const setHtml = (selector: string, html: string) => {
      const element = this.element.querySelector(selector);
      if (element) element.innerHTML = html;
    };

    setHtml("#ddb-encounter-name", `<p id="ddb-encounter-name"><i class='fas fa-question'></i> <b>Encounter:</b></p>`);
    setHtml("#ddb-encounter-summary", `<p id="ddb-encounter-summary"><i class='fas fa-question'></i> <b>Summary:</b></p>`);
    setHtml("#ddb-encounter-characters", `<p id="ddb-encounter-characters"><i class='fas fa-question'></i> <b>Characters:</b></p>`);
    setHtml("#ddb-encounter-monsters", `<p id="ddb-encounter-monsters"><i class='fas fa-question'></i> <b>Monsters:</b></p>`);
    setHtml("#ddb-encounter-difficulty", `<p id="ddb-encounter-difficulty"><i class='fas fa-question'></i> <b>Difficulty:</b></p>`);
    setHtml("#ddb-encounter-rewards", `<p id="ddb-encounter-rewards"><i class='fas fa-question'></i> <b>Rewards:</b></p>`);
    setHtml("#ddb-encounter-progress", `<p id="ddb-encounter-progress"><i class='fas fa-question'></i> <b>In Progress:</b></p>`);

    const importButton = this.element.querySelector<HTMLButtonElement>("#encounter-button");
    if (importButton) {
      importButton.disabled = true;
      importButton.innerText = "Import Encounter";
    }

    // $("#ddb-importer-encounters").css("height", "auto");
    const useDDBSave = this.element.querySelector<HTMLInputElement>("#encounter-import-policy-use-ddb-save");
    if (useDDBSave) useDDBSave.disabled = true;

    this.encounterFactory.resetEncounters();
  }

  static async importEncounter(this: DDBMuncher, _event: any, _target: any) {

    const imgSelect = this.element.querySelector<HTMLSelectElement>("#encounter-scene-img-select");
    const sceneSelect = this.element.querySelector<HTMLSelectElement>("#encounter-scene-select");
    const encounterSelect = this.element.querySelector<HTMLSelectElement>("#encounter-select");
    if (!imgSelect || !sceneSelect || !encounterSelect) {
      logger.warn("DDBMuncher: encounter import selectors missing, aborting import");
      return;
    }
    const img = imgSelect.value;
    const sceneId = sceneSelect.value;
    const id = encounterSelect.value;
    // the encounter policy checkboxes write through the queue; read them after the writes land
    await this.awaitSettingUpdates();

    // console.warn("Munching encounter!", {
    //   encounterFactory: this.encounterFactory,
    //   event: _event,
    //   target: _target,
    //   img,
    //   sceneId,
    //   id,
    // });

    try {
      logger.info("Preparing for encounter munch.");
      this._disableButtons();
      await this.encounterFactory.importEncounter(id, { img, sceneId });
      const campaignFluff = this.encounter.campaign?.name && this.encounter.campaign.name.trim() !== ""
        ? ` of ${this.encounter.name}`
        : "";
      ui.notifications.warn(`Prepare to battle heroes${campaignFluff}, your doom awaits in ${this.encounter.name}!`);

      this.notifier("Encounter munched!", { nameField: true });
    } catch (error) {
      logger.error(error);
      if (error instanceof Error) logger.error(error.stack);
    } finally {
      this._enableButtons();
    }

  }

  static openDebug(this: DDBMuncher, _event: any, _target: any) {
    new DDBDebugger({ actor: this.actor }).render({ force: true });
  }

  static openCoreSetup(this: DDBMuncher, _event: any, _target: any) {
    new DDBSetup({ callMuncher: true }).render({ force: true });
  }

  static openSourcePruner(this: DDBMuncher, _event: any, _target: any) {
    new DDBSourcePruner().render({ force: true });
  }

  static async regenerateStorage(this: DDBMuncher, _event: any, _target: any) {
    await DDBImporter.createStorage();
  }

  getCharacterId(URL: string) {
    const characterId = DDBCharacter.getCharacterId(URL);
    this.muleURL = URL;
    this.characterId = characterId;
  }

  async #handleURLUpdate(this: DDBMuncher, event: any) {
    const URL = event.currentTarget.value;
    this.getCharacterId(URL);

    const status = this.element.querySelector<HTMLElement>(".ddb-muncher .dndbeyond-url-status i");
    if (!status) return;

    if (URL === "") {
      status.classList.remove("fa-exclamation-triangle");
      status.classList.remove("fa-check-circle");
      status.classList.remove("fas");
      status.style.color = "";
    } else if (this.characterId) {
      status.classList.add("fas");
      status.classList.remove("fa-exclamation-triangle");
      status.classList.add("fa-check-circle");
      status.style.color = "green";
      await game.settings.set(SETTINGS.MODULE_ID, "munching-policy-character-url", URL);
    } else {
      this.notifier("URL format incorrect", { message: "That seems not to be the URL we expected...", isError: true });
      status.classList.add("fa-exclamation-triangle");
      status.classList.remove("fa-check-circle");
      status.style.color = "red";
    }
  }

}
