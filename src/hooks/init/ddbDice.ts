/**
 * D&D Beyond dice in Dice So Nice and Polyhedron: starts the vendored dice library
 * (vendor/dice-ddb-nice) for ddb-importer. Its settings are registered under ddb-importer with a
 * "dice-" prefix and shown on the muncher's Dice tab rather than in Foundry's settings; the picker
 * downloads through the proxy (GOD tier while dice are in trial, see canDownloadDice) and otherwise
 * works on the dice already downloaded.
 *
 * The dice-ddb-nice prototype (a dev world with its cache of every set) runs the library itself
 * when it is active; ddb-importer then starts nothing and the Dice tab drives the prototype's copy.
 * The standalone dice-ddb-nice module steps aside for ddb-importer.
 */
import { SETTINGS } from "../../config/_module";
import PatreonHelper from "../../lib/PatreonHelper";
import { getCobalt } from "../../lib/Secrets";
import utils from "../../lib/Utils";
import logger from "../../lib/Logger";
import { startDdbDice, runningApi, PROTOTYPE } from "../../../vendor/dice-ddb-nice/index.mjs";
import type { DdbDiceApi } from "../../../vendor/dice-ddb-nice/index.mjs";
import { importerSource, StoreSource } from "../../../vendor/dice-ddb-nice/picker/sources.mjs";

/** Whether Polyhedron, the other 3D dice module the dice can be sent to, is active. */
export { polyhedronActive } from "../../../vendor/dice-ddb-nice/config.mjs";

/** A downloadable or store-only source for the dice picker. */
type TDicePickerSource = NonNullable<ReturnType<typeof importerSource>> | StoreSource;

let api: DdbDiceApi | null = null;
// enable-ddb-dice as this client started: the library starts (or not) only at init
let startedEnabled: boolean | null = null;

// Where ddb-importer serves the library's own files (templates, collider rules). The picker
// source passes it too, as it is built from ddb-importer's copy even when the prototype's runs.
const DICE_ASSET_ROOT = `modules/${SETTINGS.MODULE_ID}/vendor/dice-ddb-nice`;

/**
 * Whether the user's Patreon tier can download dice. GOD tier only while dice downloads are in
 * trial; ddb-proxy's dice endpoints gate on the same tier (module/paths/dice.js), so widen both
 * together (Undying and higher is `experimentalMid`).
 */
export function canDownloadDice(): boolean {
  return PatreonHelper.calculateAccessMatrix(PatreonHelper.getPatreonTier()).god;
}

/** The user's cobalt and Patreon key for the proxy's dice endpoints, read at each request. */
function diceCredentials(): { cobalt: string; betaKey: string } {
  return { cobalt: getCobalt(), betaKey: PatreonHelper.getPatreonKey() };
}

/** The picker's source: the proxy for tiers that can download, else the dice already stored. */
export function diceSource(canDownload: boolean): TDicePickerSource {
  // importerSource is null when no proxy is configured
  const proxy = canDownload ? importerSource({ credentials: diceCredentials, assetRoot: DICE_ASSET_ROOT }) : null;
  return proxy ?? new StoreSource();
}

/** Whether the D&D Beyond dice integration is turned on for this world (the enable-ddb-dice setting). */
export function diceEnabled(): boolean {
  return utils.getSetting<boolean>("enable-ddb-dice") !== false;
}

/**
 * Starts ddb-importer's copy of the dice library, unless the integration is turned off for the
 * world (then nothing of it runs) or the dev prototype runs its own.
 */
export function startDice(): void {
  startedEnabled = diceEnabled();
  if (!startedEnabled) return;
  if ((globalThis as Record<symbol, unknown>)[PROTOTYPE] === true) return;
  api = startDdbDice({
    moduleId: SETTINGS.MODULE_ID,
    settingsPrefix: "dice-",
    assetRoot: DICE_ASSET_ROOT,
    menus: false,
    styles: true,
    source: () => diceSource(canDownloadDice()),
    logger,
  });
}

/** Whether the saved enable-ddb-dice setting differs from the one this client started with. */
export function diceReloadNeeded(): boolean {
  return startedEnabled !== null && diceEnabled() !== startedEnabled;
}

/** The running dice library's api (ddb-importer's own or the prototype's), once started. */
export function diceApi(): DdbDiceApi | null {
  return api ?? runningApi();
}
