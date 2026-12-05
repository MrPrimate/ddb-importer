// Dice So Nice's API classes (DiceSystem, DiceSFX), imported when the library starts rather than
// at module load: a host that bundles this library (ddb-importer) must still load when Dice So
// Nice is not installed, and a static import of a missing file fails the whole bundle.
// webpackIgnore keeps it a native browser import: without it webpack turns the runtime URL into
// an empty module context and the release bundle throws MODULE_NOT_FOUND.

export const DSN = { DiceSystem: null, DiceSFX: null };

let loading = null;
/** Imports Dice So Nice's api.js once; resolves to DSN. */
export function loadDsnApi() {
  loading ??= import(/* webpackIgnore: true */ foundry.utils.getRoute("modules/dice-so-nice/api.js")).then((api) =>
    Object.assign(DSN, api),
  );
  return loading;
}
