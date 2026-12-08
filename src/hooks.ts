import "./hooks/init/extendClasses";
import { logger, Logger, Notifications, utils } from "./lib/_module";

// init hooks
import { registerApi } from "./api";
import { chatHooks } from "./hooks/init/chatHooks";
import adventureImporter from "./hooks/init/adventureImporter";
import { registerJournalSheet } from "./hooks/renderJournalSheet/DDBJournalSheet";

// ready hooks
import registerSheets from "./hooks/ready/registerSheets";
import checkCompendiums from "./hooks/ready/checkCompendiums";
import registerGameSettings from "./hooks/ready/registerGameSettings";
import { itemSheets } from "./hooks/ready/items";
import checkVersion from "./hooks/ready/checkVersion";
import { loadDDBConfig } from "./hooks/ready/ddbConfig";
import { anchorInjection } from "./hooks/ready/anchorInjection";
// import { setupUpdateCreatedOrigins } from "./hooks/ready/originFixing";
import { pruneRegionTurnFlags } from "./hooks/ready/pruneRegionFlags";
import DDBEffectHooks from "./hooks/init/DDBEffectHooks";
import { preserveImportedGear } from "./hooks/init/preserveGear";
import { bindOwnMaterialConsumption } from "./hooks/init/ownMaterialConsumption";
import { limitCastProfiles } from "./hooks/init/castProfiles";
import { fixCastCheckDC } from "./hooks/init/castCheckDC";
import { fixCastDuration } from "./hooks/init/castDuration";
import { limitCoatings } from "./hooks/init/coatingEnchantment";
import { gateMagicEffects } from "./hooks/init/magicEffectGate";
import { skipFlaggedAmmunition } from "./hooks/init/attackAmmunition";
import { rebaseSelfEnchantments } from "./hooks/init/selfEnchantOrigin";
import addRegionBehaviorHooks from "./hooks/regionBehaviors/loadBehaviors";
import { setupRegionDisplayProfiles } from "./hooks/canvas/regionDisplaySetup";

// monster muncher
import { earlySettings } from "./hooks/init/settings";
import { addMuncher } from "./hooks/renderMuncher/addMuncher";
import { addStickerBrowserControl } from "./hooks/getSceneControlButtons/addStickerBrowser";

// socket messaging
import { setupSockets } from "./hooks/socket/sockets";

// image hooks
import { adventureFlags } from "./hooks/renderJournalSheet/adventure";
import { showReadAlouds } from "./hooks/renderJournalSheet/linkReadAlouds";

import { activateUpdateHooks } from "./updater/character";
import { registerCustomEnrichers } from "./hooks/ready/enrichers";
import addActivitiesHooks from "./hooks/macroActivity/loadActivity";
import { DDBEnhancers } from "./effects/_module";
import { addTattooConsumable } from "./hooks/tattoo/main";
import { registerTokenizer2FrameLoader } from "./hooks/init/tokenizer2Frames";
import { startDice } from "./hooks/init/ddbDice";
import welcomeMessage from "./hooks/ready/welcomeMessage";
import { migration } from "./hooks/ready/migraton";
import { multiSelectHover } from "./hooks/ready/multiSelectHover";
import { registerIconBrowserShiftClick } from "./hooks/ready/iconBrowserShiftClick";
import { registerExtensionRequestHandler, startCobaltExtensionBridge } from "./lib/UtilitiesExtension";
import { getClassSubclasses, getPageImportStatus, importFromPage } from "./muncher/PageImport";
import { DDBToolProficiencies, RegionDisplayProfiles } from "./lib/_module";
import RegionBehaviorSettings from "./lib/RegionBehaviorSettings";
// import { createStorage } from "./hooks/ready/storage";

// foundry is initializing
export function init() {
  earlySettings();
  Logger.setupLogger();
  registerJournalSheet();
  registerApi();
  chatHooks();
  adventureImporter();
  DDBEffectHooks.loadHooks();
  preserveImportedGear();
  bindOwnMaterialConsumption();
  limitCastProfiles();
  fixCastCheckDC();
  fixCastDuration();
  limitCoatings();
  gateMagicEffects();
  skipFlaggedAmmunition();
  rebaseSelfEnchantments();
  addRegionBehaviorHooks();
  // after earlySettings(): the region display master switch is an early setting
  setupRegionDisplayProfiles();
  registerCustomEnrichers();
  addActivitiesHooks();
  addTattooConsumable();
  registerTokenizer2FrameLoader();
  // D&D Beyond dice in Dice So Nice and Polyhedron (vendor/dice-ddb-nice): settings now, sets when DSN is ready
  startDice();
  logger.info("Init complete");
}

// foundry has localized the system config, but nothing has rendered yet
export function setup() {
  DDBToolProficiencies.registerDictionaryTools();
  RegionDisplayProfiles.markSettled();
  logger.info("Setup complete");
}

// foundry is ready
export async function onceReady() {
  await RegionBehaviorSettings.migrate().catch((error: unknown) => {
    logger.warn("Unable to copy the region import setting; it will be retried on the next load", { error });
  });
  // register the game settings
  await registerGameSettings();

  // await createStorage();

  // check for valid compendiums
  await checkCompendiums();
  DDBEnhancers.loadEnhancers();
  multiSelectHover();
  registerIconBrowserShiftClick();

  // notifications
  Notifications.registerNotifications();
  await loadDDBConfig();

  // after loadDDBConfig, which is what puts CONFIG.DDB in place: the stub tool items
  // take their descriptions from CONFIG.DDB.tools
  await DDBToolProficiencies.syncCompendiumItems();

  await migration();

  // delay the startup just a tiny little bit
  setTimeout(() => {
    checkVersion();
    // register the D&DBeyond Button on the character sheets
    registerSheets();
    itemSheets();
    // setupUpdateCreatedOrigins();
    activateUpdateHooks();
    pruneRegionTurnFlags();
    registerExtensionRequestHandler("ddb-import", importFromPage);
    registerExtensionRequestHandler("ddb-import-status", getPageImportStatus);
    registerExtensionRequestHandler("ddb-class-subclasses", getClassSubclasses);
    startCobaltExtensionBridge();
  }, 500);

  anchorInjection();
  welcomeMessage();
  logger.info("OnceReady complete");
}

export function onReady() {
  setupSockets();
}

export const renderCompendiumTab: Hooks.Function<"renderCompendiumDirectory"> = (app, html) => {
  addMuncher(app, html);
};

export const getSceneControlButtons: Hooks.Function<"getSceneControlButtons"> = (controls) => {
  addStickerBrowserControl(controls);
};

// Hooks.callAll is synchronous, so nothing awaits these: they have to swallow their own
// errors, and a compendium problem must not surface as an import failure.
function syncToolCompendiumItems(after: string) {
  DDBToolProficiencies.syncCompendiumItems().catch((error: unknown) => {
    logger.warn(`Unable to sync D&D Beyond tool compendium items after ${after}`, { error });
  });
}

// a munch may have brought in real items for tools we only had stubs for
// so relink and clear the stubs out
export const itemsCompendiumUpdateComplete: Hooks.Function<"ddb-importer.itemsCompendiumUpdateComplete"> = () => {
  syncToolCompendiumItems("an item import");
};

// an imported character may have registered custom tools that have no compendium item yet.
// The tools are already in DDBToolProficiencies.registered from parse time, so this only
// needs to trigger the write.
export const characterProcessDataComplete: Hooks.Function<"ddb-importer.characterProcessDataComplete"> = () => {
  syncToolCompendiumItems("a character import");
};

export const renderJournalSheet: Hooks.Function<"renderJournalPageSheet"> = (sheet, html, data) => {
  if (foundry.utils.getProperty(data, "cssClass") !== "editable") {
    const enableReadAloudsForAllContent = utils.getSetting<boolean>("show-read-alouds-all-content");
    if (sheet.document.flags?.ddb || enableReadAloudsForAllContent) {
      showReadAlouds(html, data);
    }
  }
  adventureFlags(sheet, html[0], data);
};

export const renderJournalEntryPageSheet: Hooks.Function<"renderJournalEntryPageSheet"> = (sheet, html, data) => {
  if (sheet.options.mode === "view") {
    const enableReadAloudsForAllContent = utils.getSetting<boolean>("show-read-alouds-all-content");
    if (sheet.document.flags?.ddb || enableReadAloudsForAllContent) {
      showReadAlouds(html, data);
    }

    adventureFlags(sheet, html, data);
  }
};
