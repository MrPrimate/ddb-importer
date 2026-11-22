// for exports
import { lib, config } from "./_module";
import { ddbDebug } from "./lib/Logger";
import DDBMonster from "./parser/DDBMonster";
import DDBMonsterFactory from "./parser/DDBMonsterFactory";
import { parseSpells } from "./muncher/spells";
import DDBItemsImporter from "./muncher/DDBItemsImporter";
import { updateWorldMonsters, resetCompendiumActorImages, parseCritters, parseTransports } from "./muncher/tools";
import DDBSelectiveMonsterUpdate from "./apps/DDBSelectiveMonsterUpdate";
import DDBEncounterFactory from "./parser/DDBEncounterFactory";
import { generateAdventureConfig, downloadAdventureConfig } from "./muncher/adventure";
import { updateDDBCharacter, activeUpdate } from "./updater/character";
import DDBCharacterManager from "./apps/DDBCharacterManager";
import { External, DDBEffectHelper, AuraAutomations } from "./effects/_module";
import DDBCompanion2014 from "./parser/companions/DDBCompanion2014";
import DDBCompanionFactory from "./parser/companions/DDBCompanionFactory";
import { calculatePrice, updateItemPrices } from "./muncher/prices";
import DDBSummonsManager from "./parser/companions/DDBSummonsManager";
import * as Enrichers from "./parser/enrichers/_module";
import * as Activities from "./parser/activities/_module";
import * as ParserLib from "./parser/lib/_module";
import DDBSummonsInterface from "./parser/companions/DDBSummonsInterface";
import { isEqual, uniq } from "../vendor/lowdash/_module.mjs";
import DDBCharacterImporter from "./muncher/DDBCharacterImporter";
import DDBDebugger from "./apps/DDBDebugger";
import AdventureMunch from "./muncher/adventure/AdventureMunch";
import { DDBMonsterDamage } from "./parser/monster/features/DDBMonsterDamage";
import DDBMonsterFeature from "./parser/monster/features/DDBMonsterFeature";
import { createStorage } from "./hooks/ready/storage";
import { sqliteCipherRaw } from "./lib/SqliteCipher";
import NativeAdventureMunch from "./muncher/adventure/native/NativeAdventureMunch";
import DDBKeyChangeDialog from "./apps/DDBKeyChangeDialog";
import RegionExpiryCleanup from "./effects/enhancers/Regions/RegionExpiryCleanup";
import { migrateJournalsToDDBSheet } from "./hooks/ready/migration/migration_5_6_0_journals";
import { migration } from "./hooks/ready/migraton";
import SpellListFactory from "./parser/spells/SpellListFactory";
import DDBSpellListFactory from "./parser/spells/DDBSpellListFactory";
import DDBMuleHandler from "./muncher/DDBMuleHandler";
import DDBCharacter from "./parser/DDBCharacter";
import DDBVehicle from "./parser/DDBVehicle";
import DDBVehicleFactory from "./parser/DDBVehicleFactory";
import DDBPartyInventoryImporter from "./muncher/DDBPartyInventoryImporter";
import DDBPartyInventory from "./muncher/DDBPartyInventory";
import DDBMaps from "./muncher/DDBMaps";
import DDBMapBrowser from "./apps/DDBMapBrowser";
import DDBStickers from "./muncher/DDBStickers";
import DDBStickerBrowser from "./apps/DDBStickerBrowser";
import DDBQuickplay from "./muncher/adventure/DDBQuickplay";
import DDBMapMetaData from "./muncher/adventure/DDBMapMetaData";
import DDBPartySync from "./apps/DDBPartySync";
import DDBAdventures from "./muncher/DDBAdventures";
import SceneCopyApp from "./apps/SceneCopyApp";
import SceneCopyBatchApp from "./apps/SceneCopyBatchApp";
import DDBRegionDisplayProfiles from "./apps/DDBRegionDisplayProfiles";
import DDBRegionDisplayConfig from "./apps/DDBRegionDisplayConfig";
import DDBImageSnipper from "./apps/DDBImageSnipper";
import { sceneFieldGroups } from "./apps/lib/sceneFieldCopy";
// import { libWrapper } from "../vendor/libwrapper/shim";

function resetSecrets() {
  game.settings.set("ddb-importer", "cobalt-cookie-local", false);
  game.settings.set("ddb-importer", "cobalt-cookie", "");
  game.settings.set("ddb-importer", "campaign-id", "");
}


function migrateAllCompendiums(value: CompendiumCollection.Any, _key: number, _map: CompendiumCollection.Any[]) {
  if (!value.locked) game.dnd5e.migrations.migrateCompendium(value);
}

function migrateCompendiums() {
  const compendiumNames = lib.CompendiumHelper.getCompendiumNames();
  game.packs.filter((pack) => compendiumNames.includes(pack.collection)).forEach(migrateAllCompendiums);
}

function debugStart() {
  ddbDebug().record = true;
}

function debugStop() {
  ddbDebug().download();
}

function testFunction(testName: string) {
  lib.logger.debug(`generating test function: ${testName}`, testName);
  const print = (...params: unknown[]) => {
    lib.logger.warn(`test function "${testName}" called with params`, { params });
  };
  return print;
}

function simpleTest(...params: unknown[]) {
  lib.logger.warn(`running simple test with params`, { params });
}

async function updateFoundryCharacters(debug = false) {
  for (const actor of game.actors.values()) {
    const ddbImported = "ddbimporter" in actor.flags;
    if (ddbImported && actor.type === "character") {
      lib.logger.info(`Updating ${actor.name} from DDB`);
      if (debug) lib.logger.error(`Importing ${actor.name} from DDB`, { actor });
      await DDBCharacterImporter.importCharacter({ actor });
    }
  }
}

async function updateDDBCharacters(debug = false) {
  for (const actor of game.actors.values()) {
    const ddbImported = "ddbimporter" in actor.flags;
    if (ddbImported && actor.type === "character") {
      lib.logger.info(`Updating ${actor.name} to DDB`);
      if (debug) lib.logger.error(`Updating ${actor.name} to DDB`, { actor });
      await updateDDBCharacter(actor as unknown as TSyncCharacterActor);
    }
  }
}


export const API_BASE = {
  socket: undefined as unknown as import("./hooks/socket/sockets").DDBSocket,
  notification: lib.Notifications.NOTIFICATION_API,
  hint: lib.Notifications.HINT_API,
  // libWrapper,
  migrations: {
    migrateCompendiums,
    migrateJournalsToDDBSheet,
    migration,
  },
  migrateCompendiums,
  compendiums: {
    migrateCompendiums,
    DDBCompendiumFolders: lib.DDBCompendiumFolders,
    getCompendiumLabel: lib.CompendiumHelper.getCompendiumLabel,
    getCompendiumType: lib.CompendiumHelper.getCompendiumType,
    getCompendiumNames: lib.CompendiumHelper.getCompendiumNames,
    deleteDefaultCompendiums: lib.CompendiumHelper.deleteDefaultCompendiums,
  },
  patreon: {
    checkPatreon: lib.PatreonHelper.checkPatreon,
    getPatreonTier: lib.PatreonHelper.getPatreonTier,
    getPatreonUser: lib.PatreonHelper.getPatreonUser,
    calculateAccessMatrix: lib.PatreonHelper.calculateAccessMatrix,
    setPatreonTier: lib.PatreonHelper.setPatreonTier,
    fetchPatreonTier: lib.PatreonHelper.fetchPatreonTier,
    getPatreonValidity: lib.PatreonHelper.getPatreonValidity,
  },
  apps: {
    DDBDebugger,
    DDBCharacterManager,
    AdventureMunch: AdventureMunch,
    DDBKeyChangeDialog: DDBKeyChangeDialog,
    DDBDebug: lib.DDBDebug,
    DDBPartySync,
    SceneCopyApp,
    SceneCopyBatchApp,
    DDBRegionDisplayProfiles,
    DDBRegionDisplayConfig,
    DDBImageSnipper,
  },
  images: {
    // author a snip entry for the proxy's enriched image data: openSnipper(url) or openSnipper({ url, name })
    openSnipper: (options: string | { url?: string; name?: string } = {}) =>
      DDBImageSnipper.open(typeof options === "string" ? { url: options } : options),
    ImageSnipper: lib.ImageSnipper,
  },
  scenes: {
    // single scene Copy Scene Fields dialog
    openCopyFields: (scene: Scene) => new SceneCopyApp(scene).render({ force: true }),
    // batch dialog, optionally seeded, e.g. { sourceFolder: "Adventures/Old Adventure", targetFolder: "New Adventure" }
    openBatchCopyFields: (options: ISceneCopyBatchOptions = {}) => SceneCopyBatchApp.open(options),
    // the same batch copy without the dialog; resolves to one result per scene pair
    batchCopyFields: (options: ISceneCopyBatchOptions) => SceneCopyBatchApp.copy(options),
    // the selectable field and group ids accepted by `fields`
    copyFieldGroups: (scenes: Scene[] = []) => sceneFieldGroups(scenes),
  },
  lib: {
    // removed integration: these warn when called
    CPRHelper: External.CPRHelperStub,
    ChrisPremadesHelper: External.CPRHelperStub,
    CompendiumHelper: lib.CompendiumHelper,
    DDBCampaigns: lib.DDBCampaigns,
    DDBPartyInventory,
    DDBCompanion2014,
    DDBCompanionFactory,
    DDBCharacter: DDBCharacter,
    // Companions,
    DDBCompendiumFolders: lib.DDBCompendiumFolders,
    DDBSimpleMacro: lib.DDBSimpleMacro,
    DDBEffectHelper,
    DDBEncounterFactory,
    DDBSources: lib.DDBSources,
    DDBItemImporter: lib.DDBItemImporter,
    DDBMacros: lib.DDBMacros,
    DDBMonster,
    DDBMonsterFactory,
    DDBVehicle,
    DDBVehicleFactory,
    DDBMonsterFeature,
    DDBMonsterDamage,
    DDBProxy: lib.DDBProxy,
    DDBSummonsManager,
    DDBSummonsInterface,
    DialogHelper: lib.DialogHelper,
    FileHelper: lib.FileHelper,
    MuncherSettings: lib.MuncherSettings,
    NameMatcher: lib.NameMatcher,
    OriginFixer: lib.OriginFixer,
    Enrichers,
    Activities,
    ParserLib,
    DDBDebug: lib.DDBDebug,
    SpellLists: {
      SpellListFactory,
      DDBSpellListFactory,
    },
    RuleFactory: ParserLib.DDBRuleJournalFactory,
    DDBMuleHandler,
    DDBMaps,
    DDBMapBrowser,
    DDBStickers,
    DDBStickerBrowser,
    DDBAdventures,
    DDBAdventure: {
      AdventureImport: (bookId: number | string, options = {}) => new NativeAdventureMunch().importBook(bookId, options),
      AdventureImportFile: () => NativeAdventureMunch.promptImportFromFile(),
    },
  },
  settings: {
    muncherSettings: lib.MuncherSettings.getMuncherSettings,
    characterSettings: lib.MuncherSettings.getCharacterImportSettings,
  },

  checkCobalt: lib.Secrets.checkCobalt,
  resetProxy: lib.DDBProxy.resetProxy,
  getDDBUserData: lib.Secrets.getUserData,
  resetSecrets,

  generateAdventureConfig,
  downloadAdventureConfig,

  importCharacter: DDBCharacterImporter.importCharacter, // imports an actor
  importCharacterById: DDBCharacterImporter.importCharacterById, // imports and actor by id
  updateDDBCharacter, // updates an actor back to ddb

  // bulk update
  updateAllPCs: {
    foundry: updateFoundryCharacters,
    ddb: updateDDBCharacters,
  },

  parse: {
    monsters: parseCritters,
    vehicles: parseTransports,
    items: DDBItemsImporter.fetchAndImportItems,
    spells: parseSpells,
  },

  party: {
    pullInventory: DDBPartyInventoryImporter.pull,
    moveItemToParty: DDBPartyInventoryImporter.moveItemToParty,
    moveItemToCharacter: DDBPartyInventoryImporter.moveItemToCharacter,
    deleteItem: DDBPartyInventoryImporter.deleteItem,
    findOrCreateActor: DDBPartyInventoryImporter.findOrCreatePartyActor,
    applyToActor: DDBPartyInventoryImporter.applyToActor,
    Importer: DDBPartyInventoryImporter,
    openSync: DDBPartySync.open,
    Sync: DDBPartySync,
  },

  prices: {
    generateXgtePrices: updateItemPrices,
    calculateXgtePrice: calculatePrice,
  },

  updateWorldMonsters,
  DDBSelectiveMonsterUpdate,

  getIconPath: lib.Iconizer.iconPath,
  iconPath: lib.Iconizer.iconPath,
  generateIcon: lib.Iconizer.generateIcon,

  importCacheLoad: ParserLib.DDBReferenceLinker.importCacheLoad,
  resetCompendiumActorImages,
  createStorage,
  proxyCache: {
    clear: lib.DDBProxyCache.clear,
    stats: lib.DDBProxyCache.stats,
    list: lib.DDBProxyCache.list,
    // run an import with cache reads skipped; results are still written so the cache refreshes. The
    // in-memory layers are dropped first, otherwise they would answer before the bypass is consulted.
    bypass: <T>(fn: () => Promise<T>): Promise<T> => lib.DDBRunContext.runWith({ bypassProxyCache: true }, async () => {
      lib.DDBProxyCache.invalidateSessionCaches();
      return fn();
    }),
  },

  generateItemMacroFlag: lib.DDBMacros.generateItemMacroFlag,
  EffectHelper: DDBEffectHelper,
  DialogHelper: lib.DialogHelper,
  effects: {
    helpers: DDBEffectHelper,
    // aliases of DDBEffectHelper functions, kept for macros that call them through this api
    addSaveAdvantageToTarget: DDBEffectHelper.addSaveAdvantageToTarget,
    attachSequencerFileToTemplate: DDBEffectHelper.attachSequencerFileToTemplate,
    checkCollision: DDBEffectHelper.checkCollision,
    checkJB2a: DDBEffectHelper.checkJB2a,
    checkTargetInRange: DDBEffectHelper.checkTargetInRange,
    configureCustomAAForCondition: DDBEffectHelper.configureCustomAAForCondition,
    findContainedTokensInTemplate: DDBEffectHelper.findContainedTokensInTemplate,
    findEffect: DDBEffectHelper.findEffect,
    findEffects: DDBEffectHelper.findEffects,
    getCantripDice: DDBEffectHelper.getCantripDice,
    getHighestAbility: DDBEffectHelper.getHighestAbility,
    isRangedWeaponAttack: DDBEffectHelper.isRangedWeaponAttack,
    requirementsSatisfied: DDBEffectHelper.requirementsSatisfied,
    selectTargetsWithinX: DDBEffectHelper.selectTargetsWithinX,
    wait: DDBEffectHelper.wait,
    AuraAutomations,
    // Activity-placed template (Region) cleanup. `scanAllScenes()` is the macro entry point:
    // it sweeps every scene, views the ones with candidates, and prompts scene by scene.
    RegionExpiry: {
      scanAllScenes: () => RegionExpiryCleanup.scanAllScenes(),
      scanCurrentScene: () => RegionExpiryCleanup.scanCurrentScene(),
      sweepScene: (scene?: any) => RegionExpiryCleanup.sweepScene(scene),
      trackedRegions: (scene?: any) => RegionExpiryCleanup.trackedRegions(scene),
      report: () => RegionExpiryCleanup.report(),
      forget: () => RegionExpiryCleanup.forget(),
      cleanup: RegionExpiryCleanup,
    },
  },
  executeDDBMacro: lib.DDBMacros.executeDDBMacro,
  // macro tools
  macros: {
    createMacro: lib.DDBMacros.createMacro,
    executeMacro: lib.DDBMacros.executeDDBMacro,
    getMacroFunction: lib.DDBMacros.getMacroFunction,
    loadMacroFile: lib.DDBMacros.loadMacroFile,
    getMacro: lib.DDBMacros.getMacro,
    executeSimpleMacro: lib.DDBSimpleMacro.execute,
  },
  debug: {
    // client-only log level for this session, e.g. "WARN"; null returns to the world setting.
    // Returns the previous override so a script can restore it
    setLogLevelOverride: (level: string | null) => lib.logger.setLevelOverride(level),
    start: debugStart,
    stop: debugStop,
    test: testFunction,
    simpleTest: simpleTest,
    utils: lib.utils,
    lib,
    importCacheLoad: ParserLib.DDBReferenceLinker.importCacheLoad,
    lowdash: {
      isEqual,
      uniq,
    },
    sqliteCipherRaw,
    // Convenience accessor for Quickplay placement data. Call from F12 with
    // `DDBImporter.debug.dumpQuickplay(canvas.scene)`. Returns scene context plus
    // every Quickplay-imported tile's raw DDB values, current placement, and
    // computed-at-import diagnostics.
    dumpQuickplay: (scene: any) => DDBQuickplay.dumpScene(scene),
    // Meta-data scene application (enrich, clearMetaData, the meta token and note placement), for authoring
    // and checking scene meta-data from the console.
    mapMetaData: DDBMapMetaData,
    // Region links (teleport destinations, toggled behaviours) left pointing at the originals after
    // regions were copied to another scene or level. `report()` lists every link on a scene (default:
    // the viewed scene) or, with `all: true`, the world; `repair()` re-points links onto the copies
    // their copiedFrom tag names. For one scene copied before the tag existed, `useNames: true` also
    // matches a unique region name; only pass it for a scene you know is a copy (an original's links
    // into other scenes would move onto same-named local regions), and preview it with
    // `report({ useNames: true })` first. `all: true` never matches names.
    regionLinks: {
      report: ({ scene = canvas?.scene, all = false, useNames = false }: { scene?: any; all?: boolean; useNames?: boolean } = {}) => (all
        ? lib.SceneRegionLinks.repairAllRegionLinks({ apply: false })
        : lib.SceneRegionLinks.repairSceneRegionLinks(scene, { apply: false, useNames })),
      repair: ({ scene = canvas?.scene, all = false, useNames = false }: { scene?: any; all?: boolean; useNames?: boolean } = {}) => (all
        ? lib.SceneRegionLinks.repairAllRegionLinks({ apply: true })
        : lib.SceneRegionLinks.repairSceneRegionLinks(scene, { apply: true, useNames })),
    },
    // Region expiry cleanup diagnostics. `report()` explains why the watcher is or is not
    // acting and how each activity-placed region currently resolves; `forget()` clears the
    // session's "keep" decisions so kept templates are offered again. The user-facing entry
    // points live on `DDBImporter.effects.RegionExpiry`.
    regionExpiry: {
      report: () => RegionExpiryCleanup.report(),
      forget: () => RegionExpiryCleanup.forget(),
      findTemplatesForEffect: (effect: any) => RegionExpiryCleanup.findTemplatesForEffect(effect),
      governingEffect: (region: any) => RegionExpiryCleanup.governingEffect(region),
      cleanup: RegionExpiryCleanup,
    },
  },
  DICTIONARY: config.DICTIONARY,
  // STATUS lived on SETTINGS until activeUpdate moved to the updater; kept here
  // so external macros calling DDBImporter.SETTINGS.STATUS.activeUpdate() still work.
  SETTINGS: { ...config.SETTINGS, STATUS: { activeUpdate } },
};

export function registerApi() {
  globalThis["DDBImporter"] = API_BASE;
  const ddbModule = game.modules.get(config.SETTINGS.MODULE_ID);
  if (!ddbModule) {
    lib.logger.warn(`Module ${config.SETTINGS.MODULE_ID} not found in game.modules, unable to attach api`);
    return;
  }
  // intentionally attaching to the game module; not part of the Module type
  foundry.utils.setProperty(ddbModule, "api", API_BASE);
  foundry.utils.setProperty(ddbModule, "DICTIONARY", config.DICTIONARY);
}
