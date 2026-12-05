// Browser side of the generic collider derivation: a die model loaded by three's GLTFLoader (Dice
// So Nice's loaderGLTF) in, a collider out. Bakes the model exactly as the module does before it
// shows a die (model-prep.mjs: rest pose, skinning, node transforms), then runs the same core
// as the prototype's collider tool (derive/collider.mjs). Meant to run once, when a set is
// downloaded (picker/sources.mjs), with the result stored next to the set.

import { prepareModel } from "../model-prep.mjs";
import { deriveCollider, colliderHidden, restClip, DIE_FACES } from "./collider.mjs";

/**
 * A set's collider hints (derive/hints.json): keyed by "<folder>/<manifest file>" for one manifest
 * of a folder, else by the folder for all of them. Shared by the download and the registered-set
 * derivation so both build the same colliders.
 */
export function hintsFor(hints, folder, manifest) {
  return hints?.sets?.[`${folder}/${manifest}`] ?? hints?.sets?.[folder] ?? {};
}

/** gltf: GLTFLoader result; entry: manifest[die]; resources: manifest.resources. */
export function colliderFromGltf(die, gltf, entry, resources, template, hint = {}) {
  const restName = restClip(entry, resources);
  const rest = restName ? gltf.animations?.find((c) => c.name === restName) : null;
  // Bake in DDB units (scale 1), no centring: the core works in the baked model space.
  // (gltf is ours to change: a clone would break skinned meshes' skeletons.)
  const { meshes } = prepareModel(gltf.scene, { baked: true }, 1, [], null, rest);
  const parts = meshes.map((m) => {
    const g = m.geometry, p = g.attributes.position;
    // Through the accessors: some models (Elder Heart) use interleaved attributes, whose .array is
    // the whole shared buffer.
    const positions = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      positions[3 * i] = p.getX(i);
      positions[3 * i + 1] = p.getY(i);
      positions[3 * i + 2] = p.getZ(i);
    }
    return {
      material: m.material?.name ?? "",
      positions,
      indices: g.index ? Uint32Array.from(g.index.array) : null,
    };
  });
  return deriveCollider(die, parts, template, { hidden: colliderHidden(entry), hint });
}

/**
 * Every die of one set. loadGltf(url) -> Promise<gltf>; modelUrl(die) -> url or null. Returns
 * { dice: { d4: collider, ... }, failed: { die: message } }.
 */
export async function deriveSet(manifest, { loadGltf, modelUrl, template, hints = {} }) {
  const dice = {}, failed = {};
  for (const die of Object.keys(DIE_FACES)) {
    const entry = manifest[die];
    const url = entry && modelUrl(die);
    if (!url) continue;
    try {
      const gltf = await loadGltf(url);
      dice[die] = colliderFromGltf(die, gltf, entry, manifest.resources ?? {}, template, {
        ...hints["*"],
        ...hints[die],
      });
    } catch (err) {
      failed[die] = err.message;
    }
  }
  return { dice, failed };
}
