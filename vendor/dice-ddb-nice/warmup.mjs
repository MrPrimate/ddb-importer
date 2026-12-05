// Compiles the shaders of the D&D Beyond dice people actually use before their first roll.
//
// A DDB die's material is DSN's shader plus our patch (material.mjs), and three compiles it the
// first time the die is drawn: a visible stall on the first roll of each set in a session. DSN's
// own preload only fetches models and textures. Here, once DSN's board exists, each die of every
// DDB set chosen in a user's DSN appearance (every user's: everyone sees everyone's rolls) is built
// through DSN's own DiceFactory.create for the board, which processes and caches the same shared
// material a roll will use; once its textures are in (their defines change the program), the
// renderer compiles it. three keys programs by their source and defines, so the roll reuses them.
// Runs on every client, in the background, one die at a time.

import { DIE_TYPES } from "./sets.mjs";
import { log } from "./log.mjs";

const BOX_WAIT_MS = 60000;    // DSN builds its board after its ready hook
const TEXTURE_WAIT_MS = 20000; // per die: our textures load after the material is built
const POLL_MS = 250;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const idle = () => new Promise((resolve) => (globalThis.requestIdleCallback ?? setTimeout)(resolve, { timeout: 2000 }));

/**
 * The DDB dice (system id -> Map(die type -> DSN appearance scope)) chosen in any user's DSN
 * appearance or role appearance flags. A "global" scope chooses every die of its system.
 * isDdb(systemId): whether a system is one of ours.
 */
export function chosenDice(users, isDdb) {
  const out = new Map();
  const add = (system, types, scope) => {
    if (!system || !types.length || !isDdb(system)) return;
    if (!out.has(system)) out.set(system, new Map());
    for (const type of types) if (!out.get(system).has(type)) out.get(system).set(type, scope);
  };
  const fromScope = (scope) => {
    for (const [key, value] of Object.entries(scope ?? {})) {
      if (!value || typeof value !== "object") continue;
      add(value.system, key === "global" ? DIE_TYPES : DIE_TYPES.includes(key) ? [key] : [], value);
    }
  };
  for (const user of users) {
    fromScope(user.getFlag?.("dice-so-nice", "appearance"));
    for (const scope of Object.values(user.getFlag?.("dice-so-nice", "roleAppearance") ?? {})) fromScope(scope);
  }
  return out;
}

/** Resolves when every DDB texture of the mesh's materials is in, or after TEXTURE_WAIT_MS. */
async function texturesIn(mesh) {
  const materials = new Set();
  mesh.traverse((o) => [o.material].flat().forEach((m) => m && materials.add(m)));
  const until = performance.now() + TEXTURE_WAIT_MS;
  while ([...materials].some((m) => (m.userData?.ddbTextures?.pending ?? 0) > 0) && performance.now() < until) {
    await sleep(POLL_MS);
  }
}

/** DSN's board scene, once it exists: { renderer, scene, camera } or null. */
async function board(dice3d) {
  const until = performance.now() + BOX_WAIT_MS;
  for (;;) {
    const s = dice3d?.box?.diceScene;
    if (s?.renderer && s.scene && s.camera && s.renderer.scopedTextureCache) return s;
    if (performance.now() > until) return null;
    await sleep(500);
  }
}

/**
 * Builds and compiles every chosen DDB die (see the header). isDdb(systemId): whether a system id
 * is one of ours. Resolves to the number of dice warmed.
 */
export async function warmDice(dice3d, isDdb) {
  const chosen = chosenDice(game.users ?? [], isDdb);
  if (!chosen.size) return 0;
  const scene = await board(dice3d);
  if (!scene) {
    log.debug("shader warm-up skipped: Dice So Nice's board is not there");
    return 0;
  }
  const { renderer, camera } = scene;
  const started = performance.now();
  let count = 0;
  for (const [system, types] of chosen) {
    for (const [type, scope] of types) {
      await idle();
      try {
        const appearance = { ...scope, system, systemSettings: scope.systemSettings ?? {} };
        const mesh = await dice3d.DiceFactory.create(renderer.scopedTextureCache, type, appearance);
        if (!mesh) continue;
        await texturesIn(mesh);
        if (renderer.compileAsync) await renderer.compileAsync(mesh, camera, scene.scene);
        else renderer.compile(mesh, camera, scene.scene);
        count++;
      } catch (err) {
        log.debug(`shader warm-up of ${system} ${type} failed`, err);
      }
    }
  }
  log.info(`compiled ${count} D&D Beyond dice ahead of the first roll (${Math.round(performance.now() - started)} ms)`);
  return count;
}
