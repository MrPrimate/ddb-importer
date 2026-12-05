// Where the library runs. The same code is started by more than one Foundry module
// (ddb-importer, the standalone dice-ddb-nice module, the dice-ddb-nice prototype), so everything that
// depends on the host lives here and is set once by startDdbDice (index.mjs):
//
// - moduleId: the host module's id. Settings are registered under it and libWrapper wrappers are
//   registered for it.
// - settingsPrefix: put before every setting key, so the library's settings cannot clash with the
//   host's own (ddb-importer has many).
// - assetRoot: the URL folder this library's own files are served from (templates, the collider
//   rules in derive/). Not import.meta.url: ddb-importer bundles the code into its dist/main.mjs.
// - roots: where dice sets are loaded from, first wins. Each { root, bundles, environment? }: a
//   folder with registry.json, tray-overrides.json and colliders/<set id>.json, the folder the
//   set files are under, and the path of DDB's tray environment panorama in the root.
// - menus: register the picker and the integration window as settings menus (a host with its own
//   screen for them, as ddb-importer, opens them itself).
// - styles: add the library's stylesheets to the page (a host whose module.json does not list
//   them, as ddb-importer's bundle).
// - source: () => the picker's source (picker/sources.mjs), when the host has one.
// - logger: { debug, info, warn, error } to write the library's messages through (log.mjs), else
//   the console.

// DSN system ids and shape names start with this, whichever module runs the library, so a user's
// choices survive a move from one host to another. Also the prefix of console messages.
export const LIB_ID = "dice-ddb-nice";

// Data folder the picker's downloads go to; it mirrors https://media.dndbeyond.com/dice/.
export const STORE_ROOT = "ddb-dice";
// DDB's tray environment panorama (media.dndbeyond.com/dice/images/common/environment.jpg) in a
// root laid out as the store.
export const ENVIRONMENT_PATH = "images/common/environment.jpg";
// DDB's tray per-set overrides (manifest.mjs) in a root.
export const OVERRIDES_FILE = "tray-overrides.json";

export const STORE = { root: STORE_ROOT, bundles: `${STORE_ROOT}/bundles` };

export const HOST = {
  moduleId: LIB_ID,
  settingsPrefix: "",
  assetRoot: `modules/${LIB_ID}/src`,
  roots: [STORE],
  menus: true,
  styles: false,
  source: null,
  logger: /** @type {Partial<Record<"debug" | "info" | "warn" | "error", (...data: any[]) => void>> | null} */ (null),
};

// The library's stylesheets, for hosts that add them at start (HOST.styles).
export const STYLESHEETS = ["styles/picker.css", "styles/dsn-features.css"];

/** Sets where the library runs (see above). Called before anything else. */
export function configure(options = {}) {
  Object.assign(HOST, options);
  HOST.assetRoot = String(HOST.assetRoot).replace(/\/$/, "");
  return HOST;
}

/** URL of one of the library's own files, e.g. asset("templates/picker.hbs"). */
export const asset = (path) => `${HOST.assetRoot}/${path}`;

export const settingKey = (key) => `${HOST.settingsPrefix}${key}`;
export const registerSetting = (key, data) => game.settings.register(HOST.moduleId, settingKey(key), data);
export const registerMenu = (key, data) => game.settings.registerMenu(HOST.moduleId, settingKey(key), data);
export const getSetting = (key) => game.settings.get(HOST.moduleId, settingKey(key));
export const setSetting = (key, value) => game.settings.set(HOST.moduleId, settingKey(key), value);

// Polyhedron, the other 3D dice module the sets can be sent to (polyhedron.mjs).
export const POLYHEDRON_ID = "polyhedron-3d-dice";
/** Whether Polyhedron is active in this world. */
// The oldest Polyhedron with the public calls the export and its effects use (getShape,
// importedFrame, onFrame, critFx per kind, skinned meshes in polyhedron.prepareDice).
export const MIN_POLYHEDRON = "0.4.3";

/** Whether version (dotted numbers) is at least min. */
export function versionAtLeast(version, min) {
  const parts = (v) => String(v ?? "").split(".").map((n) => parseInt(n, 10) || 0);
  const a = parts(version);
  const b = parts(min);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return true;
}

/** Whether Polyhedron is active but older than MIN_POLYHEDRON (then treated as absent). */
export const polyhedronOutdated = () => {
  const mod = game.modules.get(POLYHEDRON_ID);
  return !!mod?.active && !versionAtLeast(mod.version, MIN_POLYHEDRON);
};
/** Whether Polyhedron is active, at MIN_POLYHEDRON or later. */
export const polyhedronActive = () => !!game.modules.get(POLYHEDRON_ID)?.active && !polyhedronOutdated();
/** Polyhedron's API once it is ready, else null. */
export const polyhedronApi = () => game.modules.get(POLYHEDRON_ID)?.API ?? null;

/** Where DDB's tray environment panorama may be, one URL per root, in order. */
export const environmentUrls = () => HOST.roots.map((r) => `${r.root}/${r.environment ?? ENVIRONMENT_PATH}`);
/** Where DDB's tray overrides may be, one URL per root, in order. */
export const overridesUrls = () => HOST.roots.map((r) => `${r.root}/${OVERRIDES_FILE}`);
