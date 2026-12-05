// Registers DSN collision shapes from the colliders derived from DDB's models (derive/) and
// keeps the per-die face data used to read results back.
//
// Units: DSN scales a custom shape's vertices by preset.scale * baseScale, where preset.scale =
// (standard die scale) * scaleModifier, and scales a glTF model by baseScale * scaleModifier / 100
// (DSN's own model templates are ~100 units across). DDB models are ~1 unit across, so index.mjs
// scales the DDB geometry by DDB_TO_DSN_SCALE when it loads (scaleModifier stays 1: DSN's
// showcase shrinks presets whose modifier is above 1). The collider then needs
// vertices = DDB vertices * DDB_TO_DSN_SCALE / (100 * standard scale).

import { LIB_ID } from "./config.mjs";
import { log } from "./log.mjs";

// DDB d6 edge is 2 * 0.7057 model units; DSN's d6 edge is 100 model units (baseScale in the
// scene). Same factor for every die so DDB's relative die sizes are kept.
export const DDB_TO_DSN_SCALE = 100 / (2 * 0.705728);

// Colliders (derive/collider.mjs) are keyed "derived:<hash>", shared by identical ones.
export const shapeName = (die, key) => `${LIB_ID}.g${key.replace(/^derived:/, "")}.${die}`;

export function registerShapes(dice3d, shapes, dieTypes, file) {
  const standard = dice3d.DiceFactory.systems.get("standard").dice;
  const registered = {};
  for (const die of dieTypes) {
    const s = shapes.dice[die];
    const std = standard.get(die);
    if (!s || !std) {
      log.warn(`no shape or standard preset for ${die}`);
      continue;
    }
    const k = DDB_TO_DSN_SCALE / (100 * std.scale);
    const ok = dice3d.addDiceShape({
      name: shapeName(die, file),
      type: "ConvexPolyhedron",
      vertices: s.vertices.map((v) => v.map((x) => x * k)),
      faces: s.faces,
      skipLastFaceIndex: false,
      faceValues: s.faceValues,
      rotationCombinations: s.rotationCombinations,
    });
    // addDiceShape also refuses duplicates (a second ready hook): the first registration stands.
    if (!ok) log.warn(`addDiceShape refused ${shapeName(die, file)} (see DSN error above)`);
    registered[die] = shapeName(die, file);
  }
  return registered;
}

// A short stable key for a derived collider (identical dice in different sets share a DSN shape).
export function colliderKey(c) {
  const text = JSON.stringify([c.vertices, c.faces, c.faceValues]);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return `derived:${h.toString(36)}`;
}
