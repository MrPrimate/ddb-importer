// Entry of the standalone dice-ddb-nice module (built by ddb-importer's
// tools/build-dice-module.mjs): the library for worlds without ddb-importer, on the dice already
// in the Data store. It downloads nothing. When ddb-importer is active it does nothing at all:
// ddb-importer runs the same library itself.

import { startDdbDice } from "./index.mjs";
import { StoreSource } from "./picker/sources.mjs";
import { log } from "./log.mjs";

export const MODULE_ID = "dice-ddb-nice";

/** The init hook's work; exported for the tests. */
export function init() {
  if (game.modules.get("ddb-importer")?.active) {
    log.info("ddb-importer is active and runs the D&D Beyond dice itself: this module does nothing");
    return null;
  }
  const api = startDdbDice({
    moduleId: MODULE_ID,
    assetRoot: `modules/${MODULE_ID}`,
    source: () => new StoreSource(),
  });
  game.modules.get(MODULE_ID).api = api;
  return api;
}

Hooks.once("init", init);
