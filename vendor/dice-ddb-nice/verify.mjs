// Result checking: after DSN settles a die, find which DDB face actually points up on the visible
// mesh and compare it with the value DSN forced. Runs on every roll of a DDB system (cheap) and
// backs the verifyFaces() macro, which rolls every value of every die with forced results.

import { DIE_TYPES } from "./sets.mjs";
import { LIB_ID } from "./config.mjs";
import { log } from "./log.mjs";

export const stats = { pass: 0, fail: 0, failures: [] };

// DSN's forced value for a die, in the units of the shape's faceValues.
export function expectedValue(dicemesh) {
  let v = parseInt(dicemesh.forcedResult ?? dicemesh.result);
  const type = dicemesh.notation?.type;
  if ((type === "d10" || type === "d100") && v === 0) v = 10;
  return v;
}

export function makeResultChecker(shapes) {
  return ({ dice: dicemesh }) => {
    const type = dicemesh?.notation?.type;
    const shape = shapes.dice[type];
    if (!shape || dicemesh.forcedResult === undefined) return;
    // DSN's three classes, taken from the mesh (DSN does not export three).
    const Vector3 = dicemesh.position.constructor;
    const q = dicemesh.quaternion.clone();
    dicemesh.getWorldQuaternion(q);
    // d4: the value is the number at the top vertex, i.e. the face pointing down's fixture value.
    const target = type === "d4" ? -1 : 1;
    let best = null;
    for (const f of shape.faceInfo) {
      const n = new Vector3(...f.normal).applyQuaternion(q);
      if (!best || n.y * target > best.y) best = { y: n.y * target, f };
    }
    const shown = best.f.value;
    const expected = expectedValue(dicemesh);
    const tiltDeg = (Math.acos(Math.min(1, best.y)) * 180) / Math.PI;
    const ok = shown === expected;
    if (ok) stats.pass++;
    else {
      stats.fail++;
      stats.failures.push({ type, expected, shown, tiltDeg: +tiltDeg.toFixed(1), system: dicemesh.userData.system });
    }
    const shownLabel = best.f.label ?? shown;
    const tilt = tiltDeg.toFixed(1);
    const verdict = ok ? "ok" : "MISMATCH";
    log[ok ? "debug" : "warn"](`${type} forced ${expected}, face up shows ${shownLabel} (${verdict}, tilt ${tilt} deg)`);
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Macro helper: rolls every value of every die type with forced results using a DDB system and
 * reports how many showed the right face. Example: game.modules.get("dice-ddb-nice").api.verifyFaces()
 */
export async function verifyFaces({ system, dice = DIE_TYPES, perRoll = 10 } = {}) {
  const dice3d = game.dice3d;
  const systemIdToUse = system ?? [...dice3d.DiceFactory.systems.keys()].find((k) => k.startsWith(LIB_ID));
  const before = { pass: stats.pass, fail: stats.fail };
  stats.failures.length = 0;
  for (const die of dice) {
    const faces = parseInt(die.slice(1));
    const values = Array.from({ length: faces === 100 ? 10 : faces }, (_, i) => (faces === 100 ? (i + 1) * 10 : i + 1));
    for (let start = 0; start < values.length; start += perRoll) {
      const chunk = values.slice(start, start + perRoll);
      const roll = await new Roll(`${chunk.length}${die}`).evaluate();
      const term = roll.dice[0];
      chunk.forEach((v, i) => (term.results[i].result = v));
      term.options.appearance = { system: systemIdToUse };
      await dice3d.showForRoll(roll, game.user, false);
      await sleep(250);
    }
  }
  const result = {
    system: systemIdToUse,
    pass: stats.pass - before.pass,
    fail: stats.fail - before.fail,
    failures: [...stats.failures],
  };
  log.info("verifyFaces", result);
  ui.notifications?.info(`${LIB_ID}: ${result.pass} ok, ${result.fail} mismatched (see the returned report)`);
  return result;
}
